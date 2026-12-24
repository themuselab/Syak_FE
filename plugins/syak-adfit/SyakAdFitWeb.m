#import <React/RCTBridgeModule.h>
#import <AppTrackingTransparency/AppTrackingTransparency.h>
#import <WebKit/WebKit.h>
#import <AdFitSDK/AdFitSDK-Swift.h>
#if __has_include(<SyakAdFit/SyakAdFit-Swift.h>)
#import <SyakAdFit/SyakAdFit-Swift.h>
#else
#import "SyakAdFit-Swift.h"
#endif

// 웹뷰 안의 홈 피드 광고(AdFit HybridAd). 추적을 허용한 사용자의 소비자 화면 웹뷰만 SDK에 등록한다.
@interface SyakAdFitWeb : NSObject <RCTBridgeModule>
@property(nonatomic, weak) WKWebView *registered;
@property(nonatomic, copy) NSArray<NSString *> *sources;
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
      WKWebView *webView = status == ATTrackingManagerAuthorizationStatusAuthorized ? FindConsumerWebView(host) : nil;
      if (!webView) { resolve(@NO); return; }
      [self registerWebView:webView];
      // SDK가 넣는 스크립트는 다음 문서부터 실행된다. 이미 열린 화면에서도 쓰도록 지금 한 번 실행한다.
      NSString *source = [[self.sources componentsJoinedByString:@"\n;"] stringByAppendingString:@"\n;!!window.kakaoAdFitWebView"];
      [webView evaluateJavaScript:source completionHandler:^(id result, NSError *error) {
        resolve(@(!error && [result isKindOfClass:NSNumber.class] && [result boolValue]));
      }];
    });
  }];
}

- (void)registerWebView:(WKWebView *)webView {
  WKWebView *previous = self.registered;
  // 같은 웹뷰를 두 번 등록하면 같은 이름의 메시지 처리기가 겹쳐 앱이 종료된다.
  if (previous == webView) return;
  // 셸이 웹뷰를 새로 만든 경우(복구): 이전 웹뷰는 해제해야 메모리에서 내려간다.
  if (previous) [SyakAdFitRegistry unregister:previous];
  WKUserContentController *controller = webView.configuration.userContentController;
  NSArray<WKUserScript *> *before = [controller.userScripts copy];
  [AdFit registerWithWebView:webView];
  NSMutableArray<NSString *> *sources = [NSMutableArray array];
  for (WKUserScript *script in controller.userScripts) {
    if (![before containsObject:script]) [sources addObject:script.source];
  }
  self.registered = webView;
  self.sources = sources;
}
@end
