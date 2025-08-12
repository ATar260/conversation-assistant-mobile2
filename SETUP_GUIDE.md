# 🚀 Setup Guide - Real-Time GPT Conversation Helper

This guide will walk you through setting up the conversation helper app with all necessary configurations and API keys.

## 📋 Prerequisites

Before starting, ensure you have:
- [ ] Node.js 18+ installed
- [ ] Expo CLI installed (`npm install -g @expo/cli`)
- [ ] iOS device with Expo Go app (for testing)
- [ ] OpenAI API account and key

## 🔑 Step 1: OpenAI API Setup

### 1.1 Create OpenAI Account
1. Go to [OpenAI Platform](https://platform.openai.com/)
2. Sign up for an account
3. Add payment method (required for API access)

### 1.2 Generate API Key
1. Navigate to [API Keys](https://platform.openai.com/api-keys)
2. Click "Create new secret key"
3. Copy the generated key (you won't see it again!)

### 1.3 Configure Environment Variables
Create a `.env` file in the project root:

```env
# OpenAI API Configuration
EXPO_PUBLIC_OPENAI_API_KEY=sk-your-actual-api-key-here

# GPT Model Settings
EXPO_PUBLIC_GPT_MODEL=gpt-4o-mini
EXPO_PUBLIC_MAX_TOKENS=10
EXPO_PUBLIC_TEMPERATURE=0.7

# App Configuration
EXPO_PUBLIC_DEBUG=false
EXPO_PUBLIC_DEFAULT_LANGUAGE=en-US

# Rate Limiting
EXPO_PUBLIC_RATE_LIMIT_MS=1500

# Context Settings
EXPO_PUBLIC_MAX_CONTEXT_TURNS=4
EXPO_PUBLIC_SUGGESTION_HISTORY_SIZE=5
```

## 📱 Step 2: Device Setup

### 2.1 iOS Device Setup
1. Install Expo Go from the App Store
2. Ensure your device and computer are on the same WiFi network
3. Grant microphone permissions when prompted

### 2.2 Android Device Setup
1. Install Expo Go from Google Play Store
2. Enable developer options and USB debugging (if using USB)
3. Grant microphone permissions when prompted

## 🛠️ Step 3: Development Environment

### 3.1 Install Dependencies
```bash
cd ConversationApp
npm install
```

### 3.2 Start Development Server
```bash
npm start
```

### 3.3 Test the App
1. Scan the QR code with Expo Go app
2. Grant necessary permissions
3. Test the conversation helper functionality

## 🔧 Step 4: Configuration Options

### 4.1 App Settings
The app includes several configurable settings:

#### Always-On Mode
- **Purpose**: Continuous listening without manual start/stop
- **Use Case**: Hands-free operation during meetings
- **Toggle**: Use the "Always On" button in the app

#### Privacy Mode
- **Purpose**: Disable GPT API calls for privacy
- **Use Case**: Sensitive conversations or offline use
- **Toggle**: Use the "Privacy" button in the app

#### Language Settings
- **Default**: English (en-US)
- **Supported**: Any language supported by device TTS
- **Change**: Modify `EXPO_PUBLIC_DEFAULT_LANGUAGE` in `.env`

### 4.2 Performance Tuning

#### Rate Limiting
```env
EXPO_PUBLIC_RATE_LIMIT_MS=1500  # 1.5 seconds between requests
```

#### Context Management
```env
EXPO_PUBLIC_MAX_CONTEXT_TURNS=4  # Number of conversation turns to remember
```

#### Suggestion History
```env
EXPO_PUBLIC_SUGGESTION_HISTORY_SIZE=5  # Number of suggestions to save
```

## 🧪 Step 5: Testing

### 5.1 Basic Functionality Test
1. **Start Listening**: Tap the main button
2. **Speak**: Say something like "I'm having trouble with my project"
3. **Wait for Suggestion**: App should generate a 3-word phrase
4. **Hear Audio**: Suggestion should play through speakers
5. **Check History**: Review suggestion in the history section

### 5.2 Advanced Features Test
1. **Always-On Mode**: Enable and test continuous listening
2. **Privacy Mode**: Enable and verify offline suggestions work
3. **Haptic Feedback**: Feel vibration when suggestions are generated
4. **History**: Check that suggestions are saved and displayed

### 5.3 Error Handling Test
1. **No Internet**: Disconnect WiFi and test privacy mode
2. **Invalid API Key**: Test with wrong API key
3. **Rate Limiting**: Test rapid speech to trigger rate limiting
4. **Permissions**: Test without microphone permission

## 🐛 Step 6: Troubleshooting

### 6.1 Common Issues

#### "OpenAI API Key Not Found"
- **Solution**: Check `.env` file exists and API key is correct
- **Debug**: Set `EXPO_PUBLIC_DEBUG=true` in `.env`

#### "Speech Recognition Not Working"
- **Solution**: Check microphone permissions in device settings
- **Alternative**: Use privacy mode for offline testing

#### "App Crashes on Start"
- **Solution**: Clear Expo cache: `npx expo start --clear`
- **Alternative**: Restart development server

#### "Suggestions Not Appearing"
- **Solution**: Check internet connection and API key
- **Debug**: Check console logs for error messages

### 6.2 Debug Mode
Enable debug logging by setting:
```env
EXPO_PUBLIC_DEBUG=true
```

This will show:
- API request/response logs
- Speech recognition events
- Error details
- Performance metrics

## 📊 Step 7: Performance Monitoring

### 7.1 Latency Monitoring
Monitor these key metrics:
- **ASR Processing**: Should be <300ms
- **GPT Response**: Should be <500ms
- **TTS Start**: Should be <200ms
- **Total Latency**: Should be <1 second

### 7.2 Resource Usage
- **Memory**: App should use <100MB
- **CPU**: Should be optimized for continuous operation
- **Battery**: Should be efficient for background processing

## 🔒 Step 8: Security & Privacy

### 8.1 Data Handling
- **Local Storage**: Settings and history stored locally
- **API Calls**: Minimal data sent to OpenAI
- **No Recording**: Audio processed in real-time, not stored
- **Privacy Mode**: Complete offline operation available

### 8.2 Best Practices
- **API Key Security**: Never commit API keys to version control
- **Environment Variables**: Use `.env` file for sensitive data
- **Privacy Mode**: Use for sensitive conversations
- **Regular Updates**: Keep dependencies updated

## 🚀 Step 9: Production Deployment

### 9.1 Build Configuration
For production builds, update `app.json`:
```json
{
  "expo": {
    "name": "Conversation Helper",
    "slug": "conversation-helper",
    "version": "1.0.0",
    "platforms": ["ios", "android"],
    "ios": {
      "bundleIdentifier": "com.yourcompany.conversationhelper",
      "supportsTablet": true
    },
    "android": {
      "package": "com.yourcompany.conversationhelper",
      "adaptiveIcon": {
        "foregroundImage": "./assets/adaptive-icon.png",
        "backgroundColor": "#1a1a1a"
      }
    }
  }
}
```

### 9.2 EAS Build
```bash
# Install EAS CLI
npm install -g @expo/eas-cli

# Login to Expo
eas login

# Configure build
eas build:configure

# Build for iOS
eas build --platform ios

# Build for Android
eas build --platform android
```

## 📞 Support

### Getting Help
- **Documentation**: Check the main README.md
- **Issues**: Create an issue on GitHub
- **Community**: Join Expo Discord for help

### Useful Commands
```bash
# Clear cache and restart
npx expo start --clear

# Check for updates
npx expo install --fix

# Run on specific platform
npx expo start --ios
npx expo start --android
npx expo start --web

# Build for production
eas build --platform all
```

---

**🎉 Congratulations! Your conversation helper is ready to use!**

Start having more engaging conversations with AI-powered assistance! 🎤✨

