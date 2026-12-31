#import <React/RCTViewManager.h>
#import <AppTrackingTransparency/AppTrackingTransparency.h>
#import <AdFitSDK/AdFitSDK-Swift.h>

@interface SyakSearchBanner : UIView <AdFitBannerAdViewDelegate>
@property(nonatomic) NSUInteger generation;
@property(nonatomic, strong) AdFitBannerAdView *banner;
@property(nonatomic, copy) RCTDirectEventBlock onResult;
@end

@implementation SyakSearchBanner
- (void)didMoveToWindow {
  [super didMoveToWindow];
  NSUInteger generation = ++self.generation;
  if (!self.window) {
    self.banner.delegate = nil;
    [self.banner removeFromSuperview];
    self.banner = nil;
    return;
  }
  if (self.banner) return;
  // 추적 동의는 묻기만 하고 답과 관계없이 광고를 요청한다. 허용하지 않으면 iOS가 광고 식별자를 0으로 준다.
  __weak SyakSearchBanner *weakSelf = self;
  [ATTrackingManager requestTrackingAuthorizationWithCompletionHandler:^(ATTrackingManagerAuthorizationStatus status) {
    dispatch_async(dispatch_get_main_queue(), ^{
      SyakSearchBanner *view = weakSelf;
      if (!view.window || view.generation != generation) return;
      [view loadBanner];
    });
  }];
}
- (void)loadBanner {
  self.banner = [[AdFitBannerAdView alloc] initWithClientId:@"DAN-9WbUJwt1A9W2rDKt" adUnitSize:@"320x100"];
  self.banner.frame = CGRectMake(0, 0, 320, 100);
  self.banner.delegate = self;
  [self addSubview:self.banner];
  [self.banner loadAd];
}
- (void)adViewDidReceiveAd:(AdFitBannerAdView *)view {
  if (self.onResult && self.banner == view) self.onResult(@{@"filled": @YES});
}
- (void)adViewDidFailToReceiveAd:(AdFitBannerAdView *)view error:(NSError *)error {
  if (self.onResult && self.banner == view) self.onResult(@{@"filled": @NO});
}
@end

@interface SyakAdFitManager : RCTViewManager
@end
@implementation SyakAdFitManager
RCT_EXPORT_MODULE(SyakAdFit)
RCT_EXPORT_VIEW_PROPERTY(onResult, RCTDirectEventBlock)
+ (BOOL)requiresMainQueueSetup { return YES; }
- (UIView *)view { return [SyakSearchBanner new]; }
@end
