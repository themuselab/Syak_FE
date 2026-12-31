#import <React/RCTBridgeModule.h>
#import <AppTrackingTransparency/AppTrackingTransparency.h>
#import <WebKit/WebKit.h>
#import <AdFitSDK/AdFitSDK-Swift.h>

// AdFit.unRegister(webView:)는 Swift 전용이다. SDK가 빌드 서버보다 새 Xcode로 만들어져 Swift에서 import하면
// 컴파일이 안 되므로, 고정한 SDK(AdFitSDK.podspec의 commit)의 심볼을 Swift 호출 규약으로 직접 부른다.
__attribute__((swiftcall)) extern void SyakAdFitUnregister(
    WKWebView *webView, __attribute__((swift_context)) Class adFit)
    __asm__("_$s8AdFitSDK0aB0C10unRegister7webViewySo05WKWebG0C_tFZ");

// 웹뷰 안의 홈 피드 광고(AdFit HybridAd). 소비자 화면 웹뷰만 SDK에 등록한다.
// 추적 동의는 묻기만 하고 답과 관계없이 등록한다. 허용하지 않으면 iOS가 광고 식별자를 0으로 준다.
@interface SyakAdFitWeb : NSObject <RCTBridgeModule>
@property(nonatomic, weak) WKWebView *registered;
@end

@implementation SyakAdFitWeb
RCT_EXPORT_MODULE(SyakAdFitWeb)
+ (BOOL)requiresMainQueueSetup { return NO; }
- (dispatch_queue_t)methodQueue { return dispatch_get_main_queue(); }

// 사장님 모드·광고 상세 웹뷰와 섞이지 않게 주소(host)로 찾는다.
static WKWebView *FindWebView(UIView *view, NSString *host) {
  if ([view isKindOfClass:WKWebView.class] && [((WKWebView *)view).URL.host isEqualToString:host]) {
    return (WKWebView *)view;
  }
  for (UIView *child in view.subviews) {
    WKWebView *found = FindWebView(child, host);
    if (found) return found;
  }
  return nil;
}

static WKWebView *FindConsumerWebView(NSString *host) {
  for (UIScene *scene in UIApplication.sharedApplication.connectedScenes) {
    if (![scene isKindOfClass:UIWindowScene.class]) continue;
    for (UIWindow *window in ((UIWindowScene *)scene).windows) {
      WKWebView *found = FindWebView(window, host);
      if (found) return found;
    }
  }
  return nil;
}

RCT_EXPORT_METHOD(prepare:(NSString *)origin
                  resolver:(RCTPromiseResolveBlock)resolve
                  rejecter:(RCTPromiseRejectBlock)reject) {
  NSString *host = [NSURL URLWithString:origin].host;
  if (!host) { resolve(@NO); return; }
  [ATTrackingManager requestTrackingAuthorizationWithCompletionHandler:^(ATTrackingManagerAuthorizationStatus status) {
    dispatch_async(dispatch_get_main_queue(), ^{
      WKWebView *webView = FindConsumerWebView(host);
      if (!webView) { resolve(@NO); return; }
      [self registerWebView:webView];
      [self activate:webView until:[NSDate dateWithTimeIntervalSinceNow:3] resolver:resolve];
    });
  }];
}

- (void)registerWebView:(WKWebView *)webView {
  WKWebView *previous = self.registered;
  // 같은 웹뷰를 두 번 등록하면 같은 이름의 메시지 처리기가 겹쳐 앱이 종료된다.
  if (previous == webView) return;
  // 셸이 웹뷰를 새로 만든 경우(복구): 이전 웹뷰는 해제해야 메모리에서 내려간다.
  if (previous) SyakAdFitUnregister(previous, AdFit.class);
  self.registered = webView;
  [AdFit registerWithWebView:webView];
}

// 등록은 SDK 안에서 비동기로 끝나고, SDK가 넣는 스크립트는 다음 문서부터 실행된다.
// 스크립트가 들어올 때까지 기다렸다가 이미 열려 있는 화면에서도 한 번 실행한다.
- (void)activate:(WKWebView *)webView until:(NSDate *)deadline resolver:(RCTPromiseResolveBlock)resolve {
  NSMutableArray<NSString *> *sources = [NSMutableArray array];
  for (WKUserScript *script in webView.configuration.userContentController.userScripts) {
    if ([script.source containsString:@"window.kakaoAdFitWebView"]) [sources addObject:script.source];
  }
  if (!sources.count) {
    if (deadline.timeIntervalSinceNow <= 0) { resolve(@NO); return; }
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 50 * NSEC_PER_MSEC), dispatch_get_main_queue(), ^{
      [self activate:webView until:deadline resolver:resolve];
    });
    return;
  }
  [sources addObject:@"!!window.kakaoAdFitWebView"];
  [webView evaluateJavaScript:[sources componentsJoinedByString:@"\n;"] completionHandler:^(id result, NSError *error) {
    // @(a && b)는 int라 JS에 숫자 1로 전달된다. BOOL로 돌려준다.
    BOOL ready = !error && [result isKindOfClass:NSNumber.class] && [result boolValue];
    resolve(ready ? @YES : @NO);
  }];
}
@end
