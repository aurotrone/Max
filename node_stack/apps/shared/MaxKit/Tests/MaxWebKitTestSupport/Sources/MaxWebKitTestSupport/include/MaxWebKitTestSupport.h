#ifndef MAX_WEBKIT_TEST_SUPPORT_H
#define MAX_WEBKIT_TEST_SUPPORT_H

#import <WebKit/WebKit.h>

BOOL MaxWebKitTestSupportDidSuppressScreenTime(WKWebView * _Nonnull webView);

// Install only while the serialized permission boundary test owns the fixture.
BOOL MaxInstallSpeechAuthorizationFixture(void);
int MaxSpeechAuthorizationRequestCount(void);
void MaxRestoreSpeechAuthorizationFixture(void);

#endif
