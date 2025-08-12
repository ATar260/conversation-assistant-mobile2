import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Alert,
  Platform,
  AppState,
  TextInput,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Haptics from 'expo-haptics';
import * as Device from 'expo-device';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// Types
interface ConversationTurn {
  id: string;
  text: string;
  timestamp: Date;
  isUser: boolean;
}

interface Suggestion {
  id: string;
  phrase: string;
  timestamp: Date;
  context: string;
}

interface AppSettings {
  alwaysOn: boolean;
  privacyMode: boolean;
  language: string;
  hapticEnabled: boolean;
  autoPlay: boolean;
  autoReply: boolean; // New setting for automatic replies
}

interface PerformanceMetrics {
  asrLatency: number;
  gptLatency: number;
  ttsLatency: number;
  totalLatency: number;
  timestamp: Date;
}

// Constants
const GPT_API_URL = 'https://api.openai.com/v1/chat/completions';
const MAX_CONTEXT_TURNS = 4;
const SUGGESTION_HISTORY_SIZE = 5;
const RATE_LIMIT_MS = 1500; // 1.5 seconds between requests

// VAD Constants
const VAD_PAUSE_THRESHOLD = 1000; // 1 second pause detection
const VAD_AUDIO_THRESHOLD = 0.1; // Audio level threshold
const VAD_CONFIDENCE_THRESHOLD = 0.8; // Speech confidence threshold

// Web Speech Recognition API
declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function App() {
  // State
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);
  const [currentTranscript, setCurrentTranscript] = useState('');
  const [partialTranscript, setPartialTranscript] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [currentSuggestion, setCurrentSuggestion] = useState<string>('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [recognitionError, setRecognitionError] = useState<string>('');
  const [textInput, setTextInput] = useState<string>('');
  const [isTextMode, setIsTextMode] = useState(false);
  const [performanceMetrics, setPerformanceMetrics] = useState<PerformanceMetrics[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [autoReplyInterval, setAutoReplyInterval] = useState<NodeJS.Timeout | null>(null);
  const [settings, setSettings] = useState<AppSettings>({
    alwaysOn: false,
    privacyMode: false,
    language: 'en-US',
    hapticEnabled: true,
    autoPlay: true,
    autoReply: false, // New setting
  });

  // Refs
  const recognitionRef = useRef<any>(null);
  const lastRequestTimeRef = useRef<number>(0);
  const appStateRef = useRef(AppState.currentState);
  const isInitializedRef = useRef(false);
  const vadTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastSpeechTimeRef = useRef<number>(0);
  const audioLevelRef = useRef<number>(0);
  const performanceStartTimeRef = useRef<number>(0);

  // Initialize app
  useEffect(() => {
    if (!isInitializedRef.current) {
      initializeApp();
      isInitializedRef.current = true;
    }
  }, []);

  // App state change handler with enhanced background processing
  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (appStateRef.current.match(/inactive|background/) && nextAppState === 'active') {
        // App came to foreground
        console.log('App came to foreground');
        if (settings.alwaysOn && isListening) {
          startSpeechRecognition();
        }
      } else if (nextAppState.match(/inactive|background/)) {
        // App went to background
        console.log('App went to background');
        if (isListening && !settings.alwaysOn) {
          stopSpeechRecognition();
        }
      }
      appStateRef.current = nextAppState;
    });

    return () => {
      subscription?.remove();
    };
  }, [settings.alwaysOn, isListening]);

  // Auto-reply effect
  useEffect(() => {
    if (settings.autoReply && !isProcessing && !isSpeaking) {
      // Start auto-reply interval
      const interval = setInterval(() => {
        generateAutoReply();
      }, 2000); // Every 2 seconds
      
      setAutoReplyInterval(interval);
    } else {
      // Clear interval if auto-reply is disabled or app is busy
      if (autoReplyInterval) {
        clearInterval(autoReplyInterval);
        setAutoReplyInterval(null);
      }
    }

    return () => {
      if (autoReplyInterval) {
        clearInterval(autoReplyInterval);
      }
    };
  }, [settings.autoReply, isProcessing, isSpeaking]);

  // Initialize app
  const initializeApp = async () => {
    try {
      await loadSettings();
      await loadSuggestionHistory();
      await loadPerformanceMetrics();
      initializeSpeechRecognition();
    } catch (error) {
      console.error('Error initializing app:', error);
    }
  };

  // Initialize speech recognition with enhanced VAD
  const initializeSpeechRecognition = () => {
    if (Platform.OS === 'web') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = true;
        recognitionRef.current.interimResults = true;
        recognitionRef.current.lang = settings.language;
        
        recognitionRef.current.onstart = onSpeechStart;
        recognitionRef.current.onend = onSpeechEnd;
        recognitionRef.current.onerror = onSpeechError;
        recognitionRef.current.onresult = onSpeechResult;
        recognitionRef.current.onaudiostart = onAudioStart;
        recognitionRef.current.onaudioend = onAudioEnd;
        recognitionRef.current.onsoundstart = onSoundStart;
        recognitionRef.current.onsoundend = onSoundEnd;
        recognitionRef.current.onspeechstart = onSpeechStart;
        recognitionRef.current.onspeechend = onSpeechEnd;
        recognitionRef.current.onspeechresult = onSpeechResult;
      } else {
        setRecognitionError('Speech recognition not supported in this browser');
      }
    } else {
      // For mobile, we'll use a different approach
      setRecognitionError('Speech recognition requires a development build for mobile');
    }
  };

  // Enhanced VAD event handlers
  const onAudioStart = () => {
    console.log('Audio input started');
    lastSpeechTimeRef.current = Date.now();
  };

  const onAudioEnd = () => {
    console.log('Audio input ended');
    startVADTimer();
  };

  const onSoundStart = () => {
    console.log('Sound detected');
    lastSpeechTimeRef.current = Date.now();
    audioLevelRef.current = 0.5; // Simulated audio level
  };

  const onSoundEnd = () => {
    console.log('Sound ended');
    audioLevelRef.current = 0;
    startVADTimer();
  };

  // Custom Voice Activity Detection
  const startVADTimer = () => {
    if (vadTimerRef.current) {
      clearTimeout(vadTimerRef.current);
    }
    
    vadTimerRef.current = setTimeout(() => {
      const pauseDuration = Date.now() - lastSpeechTimeRef.current;
      if (pauseDuration >= VAD_PAUSE_THRESHOLD && audioLevelRef.current < VAD_AUDIO_THRESHOLD) {
        console.log('VAD: Speech pause detected, processing transcript');
        if (partialTranscript.trim()) {
          handleSpeechPause(partialTranscript.trim());
        }
      }
    }, VAD_PAUSE_THRESHOLD);
  };

  // Load settings from storage
  const loadSettings = async () => {
    try {
      const savedSettings = await AsyncStorage.getItem('conversationHelper_settings');
      if (savedSettings) {
        setSettings(JSON.parse(savedSettings));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  // Save settings to storage
  const saveSettings = async (newSettings: AppSettings) => {
    try {
      await AsyncStorage.setItem('conversationHelper_settings', JSON.stringify(newSettings));
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  // Load suggestion history
  const loadSuggestionHistory = async () => {
    try {
      const history = await AsyncStorage.getItem('conversationHelper_history');
      if (history) {
        setSuggestions(JSON.parse(history));
      }
    } catch (error) {
      console.error('Error loading history:', error);
    }
  };

  // Save suggestion history
  const saveSuggestionHistory = async (newSuggestions: Suggestion[]) => {
    try {
      await AsyncStorage.setItem('conversationHelper_history', JSON.stringify(newSuggestions));
    } catch (error) {
      console.error('Error saving history:', error);
    }
  };

  // Load performance metrics
  const loadPerformanceMetrics = async () => {
    try {
      const metrics = await AsyncStorage.getItem('conversationHelper_performance');
      if (metrics) {
        setPerformanceMetrics(JSON.parse(metrics));
      }
    } catch (error) {
      console.error('Error loading performance metrics:', error);
    }
  };

  // Save performance metrics
  const savePerformanceMetrics = async (newMetrics: PerformanceMetrics[]) => {
    try {
      await AsyncStorage.setItem('conversationHelper_performance', JSON.stringify(newMetrics));
    } catch (error) {
      console.error('Error saving performance metrics:', error);
    }
  };

  // Track performance metrics
  const trackPerformance = (startTime: number, endTime: number, type: 'asr' | 'gpt' | 'tts' | 'total') => {
    const latency = endTime - startTime;
    const newMetric: PerformanceMetrics = {
      asrLatency: type === 'asr' ? latency : 0,
      gptLatency: type === 'gpt' ? latency : 0,
      ttsLatency: type === 'tts' ? latency : 0,
      totalLatency: type === 'total' ? latency : 0,
      timestamp: new Date(),
    };

    setPerformanceMetrics(prev => {
      const updated = [newMetric, ...prev].slice(0, 10); // Keep last 10 metrics
      savePerformanceMetrics(updated);
      return updated;
    });

    console.log(`Performance ${type}: ${latency}ms`);
  };

  // Speech recognition event handlers
  const onSpeechStart = () => {
    console.log('Speech recognition started');
    setRecognitionError('');
    performanceStartTimeRef.current = Date.now();
  };

  const onSpeechEnd = () => {
    console.log('Speech recognition ended');
    if (settings.alwaysOn && isListening) {
      // Restart listening for always-on mode
      setTimeout(() => {
        if (isListening) {
          startSpeechRecognition();
        }
      }, 500);
    }
  };

  const onSpeechError = (event: any) => {
    console.error('Speech recognition error:', event.error);
    setRecognitionError(`Speech recognition error: ${event.error}`);
    
    if (settings.alwaysOn && isListening) {
      // Retry after error
      setTimeout(() => {
        if (isListening) {
          startSpeechRecognition();
        }
      }, 1000);
    }
  };

  const onSpeechResult = (event: any) => {
    let finalTranscript = '';
    let interimTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;
      const confidence = event.results[i][0].confidence;
      
      if (event.results[i].isFinal && confidence > VAD_CONFIDENCE_THRESHOLD) {
        finalTranscript += transcript;
      } else if (!event.results[i].isFinal) {
        interimTranscript += transcript;
      }
    }

    if (finalTranscript) {
      setCurrentTranscript(finalTranscript);
      setPartialTranscript('');
      const asrEndTime = Date.now();
      trackPerformance(performanceStartTimeRef.current, asrEndTime, 'asr');
      handleSpeechPause(finalTranscript);
    } else if (interimTranscript) {
      setPartialTranscript(interimTranscript);
      lastSpeechTimeRef.current = Date.now();
    }
  };

  // Start speech recognition
  const startSpeechRecognition = () => {
    if (Platform.OS === 'web' && recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error('Error starting speech recognition:', error);
        setRecognitionError('Failed to start speech recognition');
      }
    } else {
      setRecognitionError('Speech recognition not available');
    }
  };

  // Stop speech recognition
  const stopSpeechRecognition = () => {
    if (Platform.OS === 'web' && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (error) {
        console.error('Error stopping speech recognition:', error);
      }
    }
  };

  // Start listening
  const startListening = useCallback(async () => {
    setIsListening(true);
    setCurrentTranscript('');
    setPartialTranscript('');
    setRecognitionError('');
    
    try {
      startSpeechRecognition();
    } catch (error) {
      console.error('Error starting listening:', error);
      setIsListening(false);
    }
  }, [settings.language]);

  // Stop listening
  const stopListening = useCallback(async () => {
    setIsListening(false);
    setCurrentTranscript('');
    setPartialTranscript('');
    
    if (vadTimerRef.current) {
      clearTimeout(vadTimerRef.current);
    }
    
    try {
      stopSpeechRecognition();
    } catch (error) {
      console.error('Error stopping listening:', error);
    }
  }, []);

  // Handle speech pause and generate suggestion with enhanced processing
  const handleSpeechPause = useCallback(async (finalTranscript: string) => {
    if (isProcessing) return;

    // Rate limiting
    const now = Date.now();
    if (now - lastRequestTimeRef.current < RATE_LIMIT_MS) return;
    lastRequestTimeRef.current = now;

    setIsProcessing(true);
    const gptStartTime = Date.now();

    // Add user turn to conversation
    const newTurn: ConversationTurn = {
      id: Date.now().toString(),
      text: finalTranscript,
      timestamp: new Date(),
      isUser: true,
    };

    setConversation(prev => {
      const updated = [...prev, newTurn];
      // Keep only last N turns
      return updated.slice(-MAX_CONTEXT_TURNS);
    });

    try {
      const suggestion = await generateStreamingSuggestion(finalTranscript);
      if (suggestion) {
        const gptEndTime = Date.now();
        trackPerformance(gptStartTime, gptEndTime, 'gpt');
        
        addSuggestionToHistory(suggestion, finalTranscript);
        
        if (settings.autoPlay) {
          const ttsStartTime = Date.now();
          await speakSuggestion(suggestion);
          const ttsEndTime = Date.now();
          trackPerformance(ttsStartTime, ttsEndTime, 'tts');
        }
      }
    } catch (error) {
      console.error('Error generating suggestion:', error);
      // No fallback - only GPT responses
    } finally {
      setIsProcessing(false);
      const totalEndTime = Date.now();
      trackPerformance(performanceStartTimeRef.current, totalEndTime, 'total');
    }
  }, [isProcessing, conversation, settings.privacyMode, settings.autoPlay]);

  // Generate streaming suggestion (GPT only)
  const generateStreamingSuggestion = async (userInput: string): Promise<string> => {
    try {
      const context = conversation
        .slice(-MAX_CONTEXT_TURNS)
        .map(turn => `${turn.isUser ? 'User' : 'Assistant'}: ${turn.text}`)
        .join('\n');

      // Try streaming first, fallback to regular API
      const suggestion = await generateStreamingGPTResponse(context, userInput);
      return suggestion || await generateRegularGPTResponse(context, userInput);
    } catch (error) {
      console.error('GPT API error:', error);
      return ''; // Return empty string instead of fallback
    }
  };

  // Generate streaming GPT response
  const generateStreamingGPTResponse = async (context: string, userInput: string): Promise<string> => {
    try {
      setIsStreaming(true);
      setStreamingText('');

      const response = await fetch(GPT_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4',
          messages: [
            {
              role: 'user',
              content: `You are a conversation coach who helps guide natural, engaging conversations. Based on the recent conversation context, provide a 3-word phrase that would naturally lead the conversation forward in an interesting direction.

Recent conversation context: "${context}"

Your response should:
- Feel natural and conversational
- Build on what was just discussed
- Open up new topics or deeper exploration
- Be specific and actionable
- Avoid generic responses
- Create opportunities for meaningful dialogue

Examples of good responses:
- "Tell me more" (when someone mentions something briefly)
- "What happened next" (for stories)
- "How did that feel" (for experiences)
- "What's your take" (for opinions)
- "Let's explore that" (for interesting topics)

Return only the 3-word phrase, nothing else. Make it feel like a natural next step in the conversation.`
            }
          ],
          max_tokens: 20,
          temperature: 0.8,
          stream: true,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error('No response body reader available');
      }

      let suggestion = '';
      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') {
              setIsStreaming(false);
              return suggestion.trim();
            }

            try {
              const parsed = JSON.parse(data);
              const content = parsed.choices[0]?.delta?.content;
              if (content) {
                suggestion += content;
                setStreamingText(suggestion);
                
                // Start TTS as soon as we have enough content
                if (suggestion.length >= 3 && settings.autoPlay && !isSpeaking) {
                  speakSuggestion(suggestion);
                }
              }
            } catch (e) {
              // Ignore parsing errors
            }
          }
        }
      }

      setIsStreaming(false);
      return suggestion.trim();
    } catch (error) {
      console.error('Streaming GPT error:', error);
      setIsStreaming(false);
      return '';
    }
  };

  // Generate regular GPT response (fallback)
  const generateRegularGPTResponse = async (context: string, userInput: string): Promise<string> => {
          const response = await axios.post(
        GPT_API_URL,
        {
          model: 'gpt-4',
          messages: [
            {
              role: 'user',
              content: `You are a conversation coach who helps guide natural, engaging conversations. Based on the recent conversation context, provide a 3-word phrase that would naturally lead the conversation forward in an interesting direction.

Recent conversation context: "${context}"

Your response should:
- Feel natural and conversational
- Build on what was just discussed
- Open up new topics or deeper exploration
- Be specific and actionable
- Avoid generic responses
- Create opportunities for meaningful dialogue

Examples of good responses:
- "Tell me more" (when someone mentions something briefly)
- "What happened next" (for stories)
- "How did that feel" (for experiences)
- "What's your take" (for opinions)
- "Let's explore that" (for interesting topics)

Return only the 3-word phrase, nothing else. Make it feel like a natural next step in the conversation.`
            }
          ],
          max_tokens: 20,
          temperature: 0.8,
        },
      {
        headers: {
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
        timeout: 5000,
      }
    );

    const suggestion = response.data.choices[0]?.message?.content?.trim();
    return suggestion || generateFallbackSuggestion(userInput);
  };

  // Generate fallback suggestion
  const generateFallbackSuggestion = (userInput: string): string => {
    const fallbackPhrases = [
      'Tell me more',
      'What happened next',
      'How did that feel',
      'What do you think',
      'Can you explain',
      'What was that like',
      'How did you handle',
      'What did you learn',
      'What would you do',
      'How did it go'
    ];
    
    // Simple keyword-based selection
    const input = userInput.toLowerCase();
    if (input.includes('problem') || input.includes('trouble') || input.includes('issue')) {
      return 'How did you solve';
    } else if (input.includes('feel') || input.includes('emotion') || input.includes('sad') || input.includes('happy')) {
      return 'How did that feel';
    } else if (input.includes('team') || input.includes('people') || input.includes('colleague')) {
      return 'What did they say';
    } else if (input.includes('work') || input.includes('job') || input.includes('career')) {
      return 'What happened next';
    } else if (input.includes('family') || input.includes('friend') || input.includes('relationship')) {
      return 'How did that go';
    } else {
      return fallbackPhrases[Math.floor(Math.random() * fallbackPhrases.length)];
    }
  };

  // Generate automatic reply
  const generateAutoReply = async () => {
    if (isProcessing || isSpeaking) return;

    setIsProcessing(true);
    const gptStartTime = Date.now();

    try {
      // Generate a conversational prompt based on context or random topic
      const autoPrompt = generateAutoPrompt();
      
      const suggestion = await generateStreamingSuggestion(autoPrompt);
      if (suggestion && suggestion.trim()) {
        const gptEndTime = Date.now();
        trackPerformance(gptStartTime, gptEndTime, 'gpt');
        
        addSuggestionToHistory(suggestion, autoPrompt);
        
        if (settings.autoPlay) {
          const ttsStartTime = Date.now();
          await speakSuggestion(suggestion);
          const ttsEndTime = Date.now();
          trackPerformance(ttsStartTime, ttsEndTime, 'tts');
        }
      }
    } catch (error) {
      console.error('Error generating auto-reply:', error);
      // No fallback - only GPT responses
    } finally {
      setIsProcessing(false);
    }
  };

  // Generate automatic conversation prompts
  const generateAutoPrompt = (): string => {
    const autoPrompts = [
      "I'm thinking about starting a new project",
      "The weather is really nice today",
      "I had an interesting meeting earlier",
      "I'm feeling a bit tired",
      "Technology is advancing so quickly",
      "I wonder what the future holds",
      "I'm learning something new",
      "Life is full of surprises",
      "I'm grateful for good friends",
      "Sometimes I need motivation",
      "I'm planning something exciting",
      "Change can be challenging",
      "I believe in possibilities",
      "Every day is a new opportunity",
      "I'm curious about different perspectives"
    ];

    // Use conversation context if available, otherwise random prompt
    if (conversation.length > 0) {
      const lastTurn = conversation[conversation.length - 1];
      if (lastTurn.isUser) {
        // Generate a follow-up to the last user input
        return `Following up on: "${lastTurn.text}"`;
      }
    }

    // Return random prompt
    return autoPrompts[Math.floor(Math.random() * autoPrompts.length)];
  };

  // Speak suggestion
  const speakSuggestion = async (suggestion: string) => {
    try {
      console.log('Starting TTS for:', suggestion);
      setCurrentSuggestion(suggestion);
      setIsSpeaking(true);
      
      // Haptic feedback
      if (settings.hapticEnabled && Device.isDevice) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }

      // Use OpenAI TTS-1 API
      const ttsResponse = await axios.post(
        'https://api.openai.com/v1/audio/speech',
        {
          model: 'tts-1',
          input: suggestion,
          voice: 'alloy',
        },
        {
          headers: {
            'Authorization': `Bearer ${process.env.EXPO_PUBLIC_OPENAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
          responseType: 'arraybuffer',
        }
      );

      // Create blob URL for web playback
      const blob = new Blob([ttsResponse.data], { type: 'audio/mp3' });
      const audioUrl = URL.createObjectURL(blob);
      
      // Create and play audio element
      const audio = new Audio(audioUrl);
      audio.volume = 1.0;
      
      audio.onended = () => {
        console.log('TTS completed');
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
      };
      
      audio.onerror = (error) => {
        console.error('Audio playback error:', error);
        setIsSpeaking(false);
        URL.revokeObjectURL(audioUrl);
      };

      // Play the audio
      await audio.play();
      console.log('TTS started successfully');
    } catch (error) {
      console.error('TTS error:', error);
      
      // Fallback to browser speech synthesis
      try {
        if ('speechSynthesis' in window) {
          const utterance = new SpeechSynthesisUtterance(suggestion);
          utterance.rate = 0.8;
          utterance.pitch = 1.0;
          utterance.volume = 1.0;
          
          utterance.onend = () => {
            console.log('Fallback speech completed');
            setIsSpeaking(false);
          };
          
          utterance.onerror = () => {
            console.error('Fallback speech error');
            setIsSpeaking(false);
          };
          
          speechSynthesis.speak(utterance);
          console.log('Fallback speech started');
        } else {
          console.error('No speech synthesis available');
          setIsSpeaking(false);
        }
      } catch (fallbackError) {
        console.error('Fallback speech error:', fallbackError);
        setIsSpeaking(false);
      }
    }
  };

  // Add suggestion to history
  const addSuggestionToHistory = (suggestion: string, context: string) => {
    const newSuggestion: Suggestion = {
      id: Date.now().toString(),
      phrase: suggestion,
      timestamp: new Date(),
      context: context,
    };

    setSuggestions(prev => {
      const updated = [newSuggestion, ...prev].slice(0, SUGGESTION_HISTORY_SIZE);
      saveSuggestionHistory(updated);
      return updated;
    });
  };

  // Toggle always-on mode
  const toggleAlwaysOn = () => {
    const newSettings = { ...settings, alwaysOn: !settings.alwaysOn };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  // Toggle privacy mode
  const togglePrivacyMode = () => {
    const newSettings = { ...settings, privacyMode: !settings.privacyMode };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  // Toggle haptic feedback
  const toggleHapticFeedback = () => {
    const newSettings = { ...settings, hapticEnabled: !settings.hapticEnabled };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  // Toggle auto-play
  const toggleAutoPlay = () => {
    const newSettings = { ...settings, autoPlay: !settings.autoPlay };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  // Toggle auto-reply
  const toggleAutoReply = () => {
    const newSettings = { ...settings, autoReply: !settings.autoReply };
    setSettings(newSettings);
    saveSettings(newSettings);
  };

  // Manual test function
  const testSuggestion = () => {
    handleSpeechPause("This is a test message to generate a suggestion");
  };

  // Test speech function
  const testSpeech = () => {
    speakSuggestion("Hello, this is a test of the speech system");
  };

  // Submit text input
  const submitTextInput = () => {
    if (textInput.trim()) {
      handleSpeechPause(textInput.trim());
      setTextInput('');
    }
  };

  // Toggle text mode
  const toggleTextMode = () => {
    setIsTextMode(!isTextMode);
    if (isListening) {
      stopListening();
    }
  };

  // Clear history
  const clearHistory = async () => {
    Alert.alert(
      'Clear History',
      'Are you sure you want to clear all conversation and suggestion history?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            setConversation([]);
            setSuggestions([]);
            setPerformanceMetrics([]);
            await AsyncStorage.removeItem('conversationHelper_history');
            await AsyncStorage.removeItem('conversationHelper_performance');
          },
        },
      ]
    );
  };

  // Get average performance metrics
  const getAverageLatency = (type: 'asr' | 'gpt' | 'tts' | 'total') => {
    if (performanceMetrics.length === 0) return 0;
    
    const sum = performanceMetrics.reduce((acc, metric) => {
      switch (type) {
        case 'asr': return acc + metric.asrLatency;
        case 'gpt': return acc + metric.gptLatency;
        case 'tts': return acc + metric.ttsLatency;
        case 'total': return acc + metric.totalLatency;
        default: return acc;
      }
    }, 0);
    
    return Math.round(sum / performanceMetrics.length);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🎤 Conversation Helper</Text>
        <Text style={styles.headerSubtitle}>
          {isListening ? 'Recording...' : 'Tap to start recording'}
        </Text>
      </View>

      {/* Main Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Current Status */}
        <View style={styles.statusContainer}>
          <View style={styles.statusIndicator}>
            <View style={[
              styles.statusDot,
              { backgroundColor: isListening ? '#4CAF50' : '#FF5722' }
            ]} />
            <Text style={styles.statusText}>
              {isListening ? 'Recording Active' : 'Ready to Record'}
            </Text>
          </View>
          
          {isProcessing && (
            <Text style={styles.processingText}>Processing...</Text>
          )}

          {isStreaming && (
            <Text style={styles.streamingText}>Generating response...</Text>
          )}

          {recognitionError && (
            <Text style={styles.errorText}>{recognitionError}</Text>
          )}
        </View>

        {/* Current Transcript */}
        {currentTranscript && (
          <View style={styles.transcriptContainer}>
            <Text style={styles.transcriptLabel}>You said:</Text>
            <Text style={styles.transcriptText}>{currentTranscript}</Text>
          </View>
        )}

        {/* Partial Transcript */}
        {partialTranscript && !currentTranscript && (
          <View style={styles.transcriptContainer}>
            <Text style={styles.transcriptLabel}>Listening...</Text>
            <Text style={styles.transcriptText}>{partialTranscript}</Text>
          </View>
        )}

        {/* Current Suggestion */}
        {currentSuggestion && (
          <View style={styles.suggestionContainer}>
            <Text style={styles.suggestionLabel}>
              {isSpeaking ? 'Speaking...' : 'Response:'}
            </Text>
            <Text style={styles.suggestionText}>{currentSuggestion}</Text>
          </View>
        )}

        {/* Auto-Reply Status */}
        {settings.autoReply && (
          <View style={styles.autoReplyContainer}>
            <Text style={styles.autoReplyLabel}>🔄 Auto-Reply Active</Text>
            <Text style={styles.autoReplyText}>Generating responses every 2 seconds</Text>
          </View>
        )}
      </ScrollView>

      {/* Controls - Simplified */}
      <View style={styles.controlsContainer}>
        {/* Main Recording Button */}
        <TouchableOpacity
          style={[
            styles.mainButton,
            isListening && styles.mainButtonActive,
            isProcessing && styles.mainButtonProcessing
          ]}
          onPress={isListening ? stopListening : startListening}
          disabled={isProcessing}
        >
          <Text style={styles.mainButtonText}>
            {isListening ? 'Stop Recording' : 'Start Recording'}
          </Text>
        </TouchableOpacity>

        {/* Auto-Reply Toggle */}
        <TouchableOpacity
          style={[styles.autoReplyButton, settings.autoReply && styles.autoReplyButtonActive]}
          onPress={toggleAutoReply}
        >
          <Text style={styles.autoReplyButtonText}>
            Auto-Reply: {settings.autoReply ? 'ON' : 'OFF'}
          </Text>
        </TouchableOpacity>

        {/* Test Speech Button */}
        <TouchableOpacity
          style={styles.testSpeechButton}
          onPress={testSpeech}
        >
          <Text style={styles.testSpeechButtonText}>
            Test Speech
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a1a',
  },
  header: {
    backgroundColor: Platform.select({
      ios: '#007AFF',
      android: '#2196F3',
    }),
    paddingTop: Platform.select({
      ios: 20,
      android: 10,
    }),
    paddingBottom: 15,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  content: {
    flex: 1,
    padding: 20,
  },
  statusContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  processingText: {
    fontSize: 14,
    color: '#FFA726',
    fontStyle: 'italic',
  },
  streamingText: {
    fontSize: 14,
    color: '#4CAF50',
    fontStyle: 'italic',
  },
  errorText: {
    fontSize: 12,
    color: '#FF5722',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 5,
  },
  metricsContainer: {
    backgroundColor: '#2a2a2a',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  metricsLabel: {
    fontSize: 14,
    color: '#888',
    fontWeight: '600',
    marginBottom: 8,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  metricText: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '500',
  },
  transcriptContainer: {
    backgroundColor: '#2a2a2a',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  transcriptLabel: {
    fontSize: 12,
    color: '#888',
    marginBottom: 5,
  },
  transcriptText: {
    fontSize: 16,
    color: '#fff',
    lineHeight: 22,
  },
  streamingContainer: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    opacity: 0.8,
  },
  streamingLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 5,
  },
  suggestionContainer: {
    backgroundColor: '#4CAF50',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  suggestionLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginBottom: 5,
  },
  suggestionText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  historyContainer: {
    backgroundColor: '#2a2a2a',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  historyLabel: {
    fontSize: 14,
    color: '#888',
    fontWeight: '600',
  },
  clearButton: {
    fontSize: 12,
    color: '#FF5722',
    fontWeight: '600',
  },
  historyItem: {
    marginBottom: 8,
  },
  historySpeaker: {
    fontSize: 12,
    color: '#4CAF50',
    fontWeight: '600',
  },
  historyText: {
    fontSize: 14,
    color: '#fff',
    lineHeight: 20,
  },
  historyTimestamp: {
    fontSize: 10,
    color: '#666',
    marginTop: 2,
  },
  controlsContainer: {
    padding: 20,
    backgroundColor: '#2a2a2a',
  },
  mainButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 15,
    paddingHorizontal: 30,
    borderRadius: 25,
    alignItems: 'center',
    marginBottom: 15,
  },
  mainButtonActive: {
    backgroundColor: '#FF5722',
  },
  mainButtonProcessing: {
    backgroundColor: '#FFA726',
  },
  mainButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  settingsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  settingButton: {
    backgroundColor: '#3a3a3a',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 15,
    flex: 0.48,
  },
  settingButtonActive: {
    backgroundColor: '#4CAF50',
  },
  settingButtonText: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
  },
  testButton: {
    backgroundColor: '#FF9800',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
    marginTop: 10,
  },
  testButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  textInputContainer: {
    alignItems: 'center',
    marginBottom: 10,
  },
  modeButton: {
    backgroundColor: '#3a3a3a',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
  },
  modeButtonActive: {
    backgroundColor: '#4CAF50',
  },
  modeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  textInputSection: {
    marginBottom: 15,
  },
  textInput: {
    backgroundColor: '#3a3a3a',
    color: '#fff',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    minHeight: 60,
    textAlignVertical: 'top',
    marginBottom: 10,
  },
  sendButton: {
    backgroundColor: '#4CAF50',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#666',
  },
  sendButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  autoReplyContainer: {
    backgroundColor: '#FF5722',
    padding: 15,
    borderRadius: 10,
    marginTop: 15,
    alignItems: 'center',
  },
  autoReplyLabel: {
    fontSize: 14,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 5,
  },
  autoReplyText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  autoReplyButton: {
    backgroundColor: '#3a3a3a',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
  },
  autoReplyButtonActive: {
    backgroundColor: '#FF5722',
  },
  autoReplyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  testSpeechButton: {
    backgroundColor: '#FF9800',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
    marginTop: 10,
  },
  testSpeechButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
