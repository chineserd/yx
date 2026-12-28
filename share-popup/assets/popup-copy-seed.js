// 預覽用文字取自現行《海報分享贈堂-PRD》功能簡介；默認海報取既有「贈課海報配置」第 1 張，正式彈窗文案待確認。
let firstGiftPoster = 'assets/可分享海报/暑假中文陪学.png';
try {
  const posters = JSON.parse(localStorage.getItem('chineserd-poster-copy-v1') || localStorage.getItem('chineserd-share-popup-standalone-poster-copy-v1') || '[]');
  const configured = Array.isArray(posters) && posters.find(poster => poster.id === 1)?.image;
  if (typeof configured === 'string' && configured) firstGiftPoster = configured;
} catch (_) { /* 沿用第 1 张原始海报 */ }
window.SharePopupCopySeed = {
  title: '分享贈堂',
  body: '選擇海報去分享。',
  posterImage: firstGiftPoster,
  enabled: true,
  rules: { startDay: 1, endDay: 10, minPendingLessons: 1, frequency: 'daily' }
};
