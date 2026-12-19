#import <React/RCTViewManager.h>
#import <AdFitSDK/AdFitSDK-Swift.h>

@interface SyakSearchBanner : UIView <AdFitBannerAdViewDelegate>
@property(nonatomic, strong) AdFitBannerAdView *banner;
@property(nonatomic, copy) RCTDirectEventBlock onResult;
@end

@implementation SyakSearchBanner
- (void)didMoveToWindow {
  [super didMoveToWindow];
  if (!self.window) {
    self.banner.delegate = nil;
    [self.banner removeFromSuperview];
    self.banner = nil;
    return;
  }
  if (self.banner) return;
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
