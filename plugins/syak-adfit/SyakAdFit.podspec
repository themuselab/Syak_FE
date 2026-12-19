Pod::Spec.new do |s|
  s.name = 'SyakAdFit'
  s.version = '3.23.1'
  s.summary = 'SYAK iOS search banner integration'
  s.homepage = 'https://github.com/adfit/adfit-spm'
  s.author = 'SYAK'
  s.license = { :type => 'Commercial' }
  s.platform = :ios, '15.1'
  s.source = { :git => 'https://github.com/themuselab/Syak_FE.git', :tag => s.version.to_s }
  s.source_files = 'SyakAdFitManager.m'
  s.frameworks = 'AppTrackingTransparency'
  s.dependency 'React-Core'
  s.dependency 'AdFitSDK'
end
