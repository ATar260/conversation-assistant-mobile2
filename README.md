# 🎤 Real-Time GPT Conversation Helper

A mobile conversation coach built in React Native that listens to speech in real-time, understands context, and instantly suggests short, natural three-word phrases to keep conversations flowing smoothly.

## 🚀 Features

### Core Functionality
- **Real-time Speech Recognition**: Continuous listening with pause detection
- **Context-Aware Suggestions**: GPT-powered responses based on conversation history
- **Instant Text-to-Speech**: Immediate audio playback of suggestions
- **Smart Rate Limiting**: Prevents API spam with intelligent throttling
- **Privacy Mode**: On-device fallback when GPT is unavailable

### Advanced Features
- **Always-On Mode**: Continuous listening for hands-free operation
- **Suggestion History**: Track and review past conversation helpers
- **Multi-language Support**: Configurable ASR and TTS languages
- **Haptic Feedback**: Tactile responses for better UX
- **Offline Fallback**: Rule-based suggestions when internet is unavailable

## 🎯 Target Users

- **Sales Professionals**: Keep conversations engaging and flowing
- **Language Learners**: Improve conversational skills naturally
- **Social Skills Trainers**: Help clients practice better communication
- **Podcasters/Interviewers**: Quick follow-up prompts during interviews
- **Therapists**: Assist in maintaining therapeutic conversation flow

## 📱 Technical Architecture

### Frontend (React Native + Expo)
- **Speech Recognition**: `expo-speech` for TTS, simulated ASR for demo
- **Audio Processing**: `expo-av` for audio handling
- **Haptic Feedback**: `expo-haptics` for tactile responses
- **Data Persistence**: `@react-native-async-storage/async-storage`
- **API Communication**: `axios` for GPT integration

### Backend Integration
- **GPT-4o-mini**: Fast, cost-effective conversation suggestions
- **Rate Limiting**: 1 request per 1.5 seconds per session
- **Context Management**: Last 4 conversation turns for context
- **Error Handling**: Graceful fallback to rule-based suggestions

## 🛠️ Installation & Setup

### Prerequisites
- Node.js 18+ and npm
- Expo CLI
- iOS device with Expo Go app (for testing)
- Android Studio (for Android development)

### 1. Install Dependencies
```bash
cd ConversationApp
npm install
```

### 2. Configure OpenAI API
Create a `.env` file in the project root:
```env
EXPO_PUBLIC_OPENAI_API_KEY=your_openai_api_key_here
```

### 3. Start Development Server
```bash
npm start
```

### 4. Test on Device
- **iOS**: Scan QR code with Expo Go app
- **Android**: Press 'a' in terminal or scan QR code
- **Web**: Press 'w' in terminal for web testing

## 🎮 Usage Guide

### Basic Operation
1. **Start Listening**: Tap "Start Listening" button
2. **Speak Naturally**: The app will transcribe your speech
3. **Get Suggestions**: After pauses, receive 3-word conversation helpers
4. **Hear Suggestions**: Automatic text-to-speech playback
5. **Continue Conversation**: Use suggestions to keep talking

### Advanced Features

#### Always-On Mode
- Enable for continuous listening
- Automatically detects speech pauses
- Hands-free operation

#### Privacy Mode
- Disables GPT API calls
- Uses on-device rule-based suggestions
- No data sent to external servers

#### Suggestion History
- View last 5 conversation helpers
- Track conversation flow
- Review effective prompts

## 🔧 Configuration

### Environment Variables
```env
EXPO_PUBLIC_OPENAI_API_KEY=your_api_key
EXPO_PUBLIC_GPT_MODEL=gpt-4o-mini
EXPO_PUBLIC_MAX_TOKENS=10
EXPO_PUBLIC_TEMPERATURE=0.7
```

### App Settings
- **Language**: Configure ASR and TTS language
- **Always-On**: Enable continuous listening
- **Privacy Mode**: Disable cloud processing
- **Haptic Feedback**: Enable/disable tactile responses

## 📊 Performance Metrics

### Latency Targets
- **ASR Processing**: <300ms for partial results
- **GPT Response**: <500ms for suggestions
- **TTS Start**: <200ms after GPT output
- **Total Latency**: <1 second end-to-end

### Resource Usage
- **Memory**: <100MB app footprint
- **CPU**: Optimized for continuous operation
- **Battery**: Efficient background processing
- **Network**: Minimal API calls with rate limiting

## 🔒 Privacy & Security

### Data Handling
- **Local Storage**: Settings and history stored locally
- **API Calls**: Minimal data sent to OpenAI
- **No Recording**: Audio processed in real-time, not stored
- **Privacy Mode**: Complete offline operation available

### Permissions Required
- **Microphone**: For speech recognition
- **Storage**: For app settings and history
- **Network**: For GPT API calls (optional)

## 🚀 Development Workflow

### For iOS Development
```bash
# Start Expo development server
npm start

# Run on iOS simulator (Mac only)
npm run ios

# Test on physical iOS device
# Scan QR code with Expo Go app
```

### For Android Development
```bash
# Start Expo development server
npm start

# Run on Android emulator
npm run android

# Test on physical Android device
# Scan QR code with Expo Go app
```

### For Web Development
```bash
# Start Expo development server
npm start

# Run on web browser
npm run web
```

## 🐛 Troubleshooting

### Common Issues

#### Speech Recognition Not Working
- Check microphone permissions
- Ensure device is not muted
- Try restarting the app

#### GPT Suggestions Not Appearing
- Verify OpenAI API key is set
- Check internet connection
- Review API rate limits

#### Audio Playback Issues
- Check device volume
- Ensure TTS is enabled
- Try different language settings

#### Performance Issues
- Close other apps
- Restart development server
- Check device memory usage

### Debug Mode
Enable debug logging by setting:
```env
EXPO_PUBLIC_DEBUG=true
```

## 🔮 Future Enhancements

### Planned Features
- **Real ASR Integration**: Replace simulation with actual speech recognition
- **Voice Activity Detection**: Improved pause detection
- **Multi-language Support**: Additional language packs
- **Custom Suggestion Styles**: Different conversation personalities
- **Analytics Dashboard**: Track conversation effectiveness
- **Export Functionality**: Save conversation logs

### Technical Improvements
- **Offline ASR**: On-device speech recognition
- **Streaming GPT**: Real-time token streaming
- **Background Processing**: Always-on listening
- **Cloud Sync**: Cross-device settings sync
- **Advanced Analytics**: Conversation insights

## 📚 API Documentation

### GPT Integration
```typescript
interface GPTRequest {
  model: 'gpt-4o-mini';
  messages: Array<{
    role: 'system' | 'user';
    content: string;
  }>;
  max_tokens: number;
  temperature: number;
}

interface GPTResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}
```

### Local Storage Schema
```typescript
interface AppSettings {
  alwaysOn: boolean;
  privacyMode: boolean;
  language: string;
}

interface SuggestionHistory {
  id: string;
  phrase: string;
  timestamp: Date;
  context: string;
}
```

## 🤝 Contributing

### Development Setup
1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

### Code Style
- Use TypeScript for type safety
- Follow React Native best practices
- Include proper error handling
- Add comprehensive comments

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **OpenAI**: For GPT API access
- **Expo**: For React Native development tools
- **React Native Community**: For voice recognition libraries
- **Contributors**: For feedback and improvements

## 📞 Support

For questions, issues, or feature requests:
- Create an issue on GitHub
- Check the troubleshooting guide
- Review the documentation

---

**Happy Conversing! 🎤✨**
