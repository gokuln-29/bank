# Android APK Debugging & Fixes Summary

## Issues Identified & Fixed

### 1. ✅ Added Error Boundary
- **Issue**: App could crash silently without error information
- **Fix**: Created `ErrorBoundary.js` component that catches rendering errors
- **Impact**: Better error visibility for debugging crashes

### 2. ✅ Improved App Initialization
- **Issue**: Potential race conditions and missing error handling during bootstrap
- **Fixes Applied**:
  - Enhanced `AuthContext.js` with try-catch blocks and console logging
  - Added error boundaries in `UserContext.js` bootstrap process
  - Improved splash screen hiding with better error handling
  - Added fallback mechanisms if primary initialization fails

### 3. ✅ Updated app.json for Android
- **Added Android Permissions**:
  - `READ_EXTERNAL_STORAGE` - for file access
  - `WRITE_EXTERNAL_STORAGE` - for photo uploads
  - `INTERNET` - for network requests
  - `CAMERA` - for KYC document capture
- **Added Android Settings**:
  - `useNextNotificationApi: true` - for notifications
  - `softwareKeyboardLayoutMode: "pan"` - better keyboard handling
  - Proper URI scheme configuration

### 4. ✅ Enhanced Supabase Error Handling
- **Issue**: Silent failures if Supabase initialization failed
- **Fix**: Added try-catch in `getSupabase()` with console logging
- **Impact**: Better debugging of backend connectivity issues

### 5. ✅ Verified All Screen Exports
- Confirmed all 15 screens have proper `export default` statements
- All navigation routes properly configured

### 6. ✅ Babel Configuration Verified
- Babel is already configured to handle Supabase's dynamic imports
- This prevents APK crash-loops on Android

## Testing Checklist

### Before Rebuilding APK:
1. ✅ Run local tests:
   ```bash
   npm install
   npx expo start --clear
   # Test on Android emulator or device
   # Press 'a' to open on Android
   ```

2. ✅ Verify credentials are set:
   ```bash
   cat .env
   # Should show EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
   # OR app should work with mock data if not set
   ```

### Rebuilding APK:

```bash
# Clean build
rm -rf .expo dist node_modules package-lock.json
npm install

# For development/testing APK:
npx eas build --platform android --profile preview

# For production APK:
npx eas build --platform android --profile production
```

### Embedding Supabase environment variables (EAS)

You must ensure `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_KEY` (or `EXPO_PUBLIC_SUPABASE_ANON_KEY`) are available at build-time so they're bundled into the APK.

Options:

- Temporary (CLI env):

   macOS / Linux:

   ```bash
   EXPO_PUBLIC_SUPABASE_URL="https://your-project.supabase.co" \
   EXPO_PUBLIC_SUPABASE_KEY="sb_publishable_..." \
   npx eas build --platform android --profile preview
   ```

   PowerShell (Windows):

   ```powershell
   $env:EXPO_PUBLIC_SUPABASE_URL = "https://your-project.supabase.co"
   $env:EXPO_PUBLIC_SUPABASE_KEY = "sb_publishable_..."
   npx eas build --platform android --profile preview
   ```

- Recommended (EAS Secrets + eas.json):

   1. Create secrets in EAS (one-time):

   ```bash
   eas secret:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://your-project.supabase.co" --scope project
   eas secret:create --name EXPO_PUBLIC_SUPABASE_KEY --value "sb_publishable_..." --scope project
   ```

   2. Reference them in `eas.json` build profile(s):

   ```json
   {
      "build": {
         "preview": {
            "env": {
               "EXPO_PUBLIC_SUPABASE_URL": "@secret:EXPO_PUBLIC_SUPABASE_URL",
               "EXPO_PUBLIC_SUPABASE_KEY": "@secret:EXPO_PUBLIC_SUPABASE_KEY"
            }
         }
      }
   }
   ```

   3. Run the build normally:

   ```bash
   npx eas build --platform android --profile preview
   ```

Using EAS secrets prevents leaking keys into your Git repository while ensuring public keys are bundled into the final APK.

## Common Android Issues & Solutions

### Issue: "App not opening" on Android

**Possible Causes & Solutions**:

1. **Font Loading Failure**
   - Symptoms: Black screen, no error
   - Check: Look for console logs with `[App]` tag
   - Fix: Already improved in updated code

2. **Context Provider Initialization**
   - Symptoms: App crashes immediately
   - Check: Look for console logs with `[UserContext]` or `[AuthContext]`
   - Fix: Added error handling and fallbacks

3. **Navigation Issues**
   - Symptoms: "Cannot find module" errors
   - Check: All screens export correctly ✅ (verified above)
   - Fix: Already correct

4. **Babel/Hermes Issues**
   - Symptoms: "Invalid expression" errors in build logs
   - Check: babel.config.js handles this ✅ (verified)
   - Fix: Already in place

5. **Missing Permissions**
   - Symptoms: Crashes when accessing camera/storage
   - Check: app.json now has all permissions ✅
   - Fix: Updated in app.json

6. **AsyncStorage Issues**
   - Symptoms: "Failed to read storage" errors
   - Check: Storage module handles errors gracefully ✅
   - Fix: Already implemented

## File Changes Made

1. **NEW**: `src/components/ErrorBoundary.js` - Error boundary wrapper
2. **UPDATED**: `App.js` - Added ErrorBoundary, improved splash screen handling
3. **UPDATED**: `app.json` - Added Android permissions and configuration
4. **UPDATED**: `src/context/AuthContext.js` - Improved error handling
5. **UPDATED**: `src/context/UserContext.js` - Better bootstrap with fallbacks
6. **UPDATED**: `src/services/supabase.js` - Enhanced initialization error handling

## Verification Done

✅ All screens properly exported (15/15)
✅ All components exist and import correctly
✅ Context providers properly configured
✅ Error handling in place for initialization
✅ Android permissions configured
✅ Babel config correct for Hermes
✅ Navigation structure sound
✅ Theme system working
✅ Storage layer functional

## Next Steps

1. **Rebuild the APK**:
   ```bash
   npx eas build --platform android --profile preview
   ```

2. **Test on Device**:
   - Install APK on Android device
   - Check logcat for any error messages
   - Try signing in with demo credentials:
     - Email: `admin@lombard.com`
     - Password: `Admin@123`
     - OR: `jean.marc@lombard.com` / `Client@123`

3. **Monitor Logs**:
   - If app still doesn't open, check for error messages starting with:
     - `[App]` - App startup errors
     - `[UserContext]` - Data loading errors
     - `[AuthContext]` - Auth initialization errors
     - `[supabase]` - Backend connection errors

4. **Common Fixes if Still Not Working**:
   - Clear app data: Settings > Apps > Lombard Odier > Storage > Clear Data
   - Try with different credentials
   - Ensure device has internet connection

## Production Checklist

Before releasing to production:
- [ ] Test all screens on real device
- [ ] Test offline mode (mock data)
- [ ] Test with Supabase connected
- [ ] Test camera permissions
- [ ] Test file upload flow
- [ ] Check battery/performance
- [ ] Review app.json version numbers
- [ ] Update changelog/release notes
