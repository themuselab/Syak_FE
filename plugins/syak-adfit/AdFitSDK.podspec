Pod::Spec.new do |s|
  s.name = 'AdFitSDK'
  s.version = '3.23.1'
  s.summary = 'SYAK iOS search banner integration'
  s.homepage = 'https://github.com/adfit/adfit-spm'
  s.author = 'SYAK'
  s.license = { :type => 'Commercial' }
  s.platform = :ios, '15.1'
  s.source = { :git => 'https://github.com/adfit/adfit-spm.git', :commit => 'f62527cb583ff7f92bbb62bcac167c03c9247389' }
  s.vendored_frameworks = 'Frameworks/AdFitSDK.xcframework'
end
