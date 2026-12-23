try {
  var saved = JSON.parse(localStorage.getItem('pencere-onu-v3') || 'null');
  if (saved && saved.time) document.documentElement.dataset.time = saved.time;
  var hava = localStorage.getItem('pencere-onu-hava');
  if (hava === 'acik' || hava === 'kar' || hava === 'yagmur') {
    document.documentElement.dataset.weather = hava;
    document.documentElement.dataset.raining = hava === 'yagmur' ? '1' : '0';
  }
  var dil = localStorage.getItem('pencere-onu-dil');
  if (dil === 'en' || dil === 'tr') document.documentElement.lang = dil;
} catch (err) {}
