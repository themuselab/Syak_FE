import AdFitSDK
import WebKit

// AdFit.unRegister는 Objective-C에 공개돼 있지 않아 Swift로 감싼다.
@objc(SyakAdFitRegistry)
public final class SyakAdFitRegistry: NSObject {
  @objc public static func unregister(_ webView: WKWebView) {
    AdFit.unRegister(webView: webView)
  }
}
