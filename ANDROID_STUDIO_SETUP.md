# Android Studio Setup for React Native iOS/Android Development

## Why Android Studio for React Native?

Android Studio is an excellent choice for React Native development because it provides:
- 🎯 **Android Emulator**: Test your app on virtual Android devices
- 🔧 **Development Tools**: Built-in debugging and profiling
- 📱 **Device Management**: Easy connection to physical Android devices
- 🛠️ **Gradle Build System**: Native Android build tools
- 🔍 **Code Inspection**: Advanced code analysis and refactoring

## Prerequisites

### 1. Install Android Studio
Download and install Android Studio from: https://developer.android.com/studio

### 2. Install Required SDK Components
Open Android Studio and install:
- **Android SDK Platform-Tools**
- **Android SDK Build-Tools**
- **Android SDK Platform** (API level 33 or higher)
- **Android Emulator**
- **Android SDK Tools**

### 3. Set Up Environment Variables
Add these to your Windows PATH:
```
ANDROID_HOME=C:\Users\[YourUsername]\AppData\Local\Android\Sdk
ANDROID_SDK_ROOT=C:\Users\[YourUsername]\AppData\Local\Android\Sdk
```

## Setting Up Android Emulator

### 1. Create Virtual Device
1. Open Android Studio
2. Go to **Tools** → **AVD Manager** (Android Virtual Device Manager)
3. Click **Create Virtual Device**
4. Choose a device definition (e.g., Pixel 7)
5. Select a system image (API 33 or higher recommended)
6. Configure the AVD and click **Finish**

### 2. Recommended Emulator Settings
- **RAM**: 4GB or more
- **Internal Storage**: 8GB or more
- **Graphics**: Hardware acceleration (HAXM)
- **Multi-core CPU**: 2-4 cores

## Running Your React Native App

### Method 1: Using Android Studio Emulator
1. **Start the emulator** from AVD Manager
2. **Run the app**:
   ```bash
   npm run android
   # or
   expo start --android
   ```

### Method 2: Using Expo with Android Studio
1. **Start Expo development server**:
   ```bash
   npm start
   ```
2. **Press 'a'** in the terminal to open Android emulator
3. **Or scan QR code** with Expo Go app on Android device

### Method 3: Direct Android Studio Integration
1. Open Android Studio
2. Open the `android` folder from your React Native project
3. Sync Gradle files
4. Run the app directly from Android Studio

## Development Workflow

### 1. Start Development Server
```bash
# In your project directory
npm start
```

### 2. Open Android Emulator
- Launch from AVD Manager in Android Studio
- Or use command line: `emulator -avd [YourAVDName]`

### 3. Run on Android
```bash
# In a new terminal
npm run android
```

### 4. Hot Reload
- Make changes to your code
- Save the file
- The app will automatically reload on the emulator

## Android Studio Features for React Native

### 1. Layout Inspector
- **Tools** → **Layout Inspector**
- Inspect UI components and their properties
- Debug layout issues

### 2. Profiler
- **View** → **Tool Windows** → **Profiler**
- Monitor CPU, memory, and network usage
- Optimize app performance

### 3. Logcat
- **View** → **Tool Windows** → **Logcat**
- View console logs and debugging information
- Filter logs by package, level, or text

### 4. Device File Explorer
- **View** → **Tool Windows** → **Device File Explorer**
- Browse files on the emulator or connected device
- Useful for debugging file operations

## Cross-Platform Development

### Testing on Both Platforms
1. **iOS Testing** (requires Mac or cloud):
   - Use Expo Go on iOS device
   - Or iOS Simulator on Mac

2. **Android Testing** (using Android Studio):
   - Use Android Emulator
   - Or physical Android device

### Platform-Specific Code
```typescript
import { Platform } from 'react-native';

// Platform-specific styling
const styles = StyleSheet.create({
  container: {
    ...Platform.select({
      ios: {
        backgroundColor: '#007AFF',
      },
      android: {
        backgroundColor: '#2196F3',
      },
    }),
  },
});
```

## Troubleshooting

### Common Android Studio Issues

1. **Emulator Won't Start**:
   - Enable virtualization in BIOS (Intel VT-x/AMD-V)
   - Install Intel HAXM: `sdkmanager "extras;intel;Hardware_Accelerated_Execution_Manager"`

2. **Gradle Sync Failed**:
   - Check internet connection
   - Clear Gradle cache: `./gradlew clean`
   - Update Android Studio

3. **App Won't Install**:
   - Check available storage on emulator
   - Uninstall previous version
   - Clear app data

4. **Performance Issues**:
   - Increase emulator RAM
   - Enable hardware acceleration
   - Close unnecessary applications

### Environment Setup Issues

1. **ANDROID_HOME Not Found**:
   ```bash
   # Add to Windows PATH
   setx ANDROID_HOME "C:\Users\[Username]\AppData\Local\Android\Sdk"
   ```

2. **SDK Tools Missing**:
   - Open Android Studio
   - Go to **SDK Manager**
   - Install missing components

## Advanced Configuration

### 1. Custom Emulator Configurations
Create different emulators for testing:
- **Phone**: Pixel 7, Galaxy S23
- **Tablet**: Pixel Tablet, Galaxy Tab
- **Different API levels**: Test compatibility

### 2. Performance Optimization
```bash
# Enable hardware acceleration
emulator -avd [AVDName] -gpu host -accel on

# Increase memory
emulator -avd [AVDName] -memory 4096
```

### 3. Debugging Configuration
Add to `android/app/build.gradle`:
```gradle
android {
    buildTypes {
        debug {
            debuggable true
        }
    }
}
```

## Best Practices

### 1. Development Workflow
- Use Android Studio for Android-specific debugging
- Use Expo for cross-platform development
- Test on both platforms regularly

### 2. Performance
- Use Release builds for performance testing
- Monitor memory usage in Profiler
- Optimize images and assets

### 3. Testing
- Test on multiple screen sizes
- Test on different Android versions
- Use physical devices for final testing

## Next Steps

1. **Set up Android Studio** following this guide
2. **Create an Android emulator** for testing
3. **Run your app** on Android: `npm run android`
4. **Test cross-platform compatibility**
5. **Set up debugging** with Android Studio tools

## Resources

- [Android Studio Documentation](https://developer.android.com/studio)
- [React Native Android Setup](https://reactnative.dev/docs/environment-setup)
- [Android Emulator Guide](https://developer.android.com/studio/run/emulator)
- [Expo Android Development](https://docs.expo.dev/workflow/android-studio/)

Happy developing! 🚀

