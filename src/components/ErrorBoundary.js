import React from 'react';
import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({
      error,
      errorInfo,
    });

    // Log to console for debugging
    console.error('ErrorBoundary caught an error:', error);
    console.error('Error details:', errorInfo);
  }

  reset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  render() {
    if (this.state.hasError) {
      const errorMessage = this.state.error?.toString() || 'Unknown error';
      const stack = this.state.errorInfo?.componentStack || this.state.error?.stack || '';

      const Wrapper = Platform.OS === 'web' ? View : SafeAreaView;

      // Always show stack details — banking app crashes in production are critical
      // and the user (or a tester sending logs back) needs context, not "Something
      // went wrong" with nothing actionable.
      return (
        <Wrapper style={styles.container}>
          <View style={styles.content}>
            <Text style={styles.title}>App Error</Text>
            <Text style={styles.message}>{errorMessage}</Text>
            {stack ? (
              <ScrollView style={styles.stack}>
                <Text style={styles.stackText}>{stack}</Text>
              </ScrollView>
            ) : null}
            <Text style={styles.action} onPress={this.reset}>
              Try Again
            </Text>
          </View>
        </Wrapper>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  action: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 20,
    textAlign: 'center',
  },
  container: {
    backgroundColor: '#FFFFFF',
    flex: 1,
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: 24,
  },
  message: {
    color: '#333333',
    fontSize: 14,
    marginTop: 12,
  },
  stack: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    marginTop: 16,
    maxHeight: 200,
    padding: 12,
  },
  stackText: {
    color: '#666666',
    fontSize: 11,
    fontFamily: 'Menlo',
  },
  title: {
    color: '#000000',
    fontSize: 18,
    fontWeight: 'bold',
  },
});
