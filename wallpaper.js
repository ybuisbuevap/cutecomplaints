const wallpapers = [
  [
    "wallpapers/portrait-1.jpg",
    "wallpapers/extension-1.png"
  ],
  [
    "wallpapers/portrait-2.jpg",
    "wallpapers/extension-2.png"
  ],
  [
    "wallpapers/portrait-3.jpg",
    "wallpapers/extension-3.png"
  ],
  [
    "wallpapers/portrait-4.jpg",
    "wallpapers/extension-4.png"
  ],
  [
    "wallpapers/portrait-5.jpg",
    "wallpapers/extension-5.png"
  ],
  [
    "wallpapers/portrait-6.jpg",
    "wallpapers/extension-6.png"
  ],
  [
    "wallpapers/portrait-7.jpg",
    "wallpapers/extension-7.png"
  ],
  [
    "wallpapers/portrait-8.jpg",
    "wallpapers/extension-8.png"
  ],
  [
    "wallpapers/portrait-9.jpg",
    "wallpapers/extension-9.png"
  ],
  [
    "wallpapers/portrait-10.jpg",
    "wallpapers/extension-10.png"
  ]
];
function applyWallpaper() {
  const key = 'cc-wallpaper-v1-' + (document.querySelector('.receiver') ? 'receiver' : 'sender');
  let state = {bag: [], last: -1};
  try { const saved = JSON.parse(localStorage.getItem(key)); if(saved && Array.isArray(saved.bag) && saved.bag.every(i => Number.isInteger(i) && i >= 0 && i < wallpapers.length) && new Set(saved.bag).size === saved.bag.length) state = saved; } catch (_) {}
  if (!state.bag.length) {
    state.bag = wallpapers.map((_,i)=>i);
    for(let i=state.bag.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[state.bag[i],state.bag[j]]=[state.bag[j],state.bag[i]];}
    if(state.bag[0]===state.last) [state.bag[0],state.bag[1]]=[state.bag[1],state.bag[0]];
  }
  const index=state.bag.shift(); state.last=index;
  try {localStorage.setItem(key,JSON.stringify(state));} catch (_) {}
  const [portrait,extension]=wallpapers[index];
  document.querySelector('.wall').style.backgroundImage=`url("${portrait}")`;
  document.querySelector('.extension').style.backgroundImage=`url("${extension}")`;
  document.querySelector('.portrait').src=portrait;
}
applyWallpaper();
window.addEventListener('pageshow', event => {if(event.persisted) applyWallpaper();});
// Support keyboard activation of the two minimal file-upload labels.
document.querySelectorAll('.tools label').forEach(label => label.addEventListener('keydown', event => {if(event.key==='Enter'||event.key===' '){event.preventDefault();document.getElementById(label.htmlFor).click();}}));
