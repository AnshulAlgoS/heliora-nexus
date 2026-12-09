// Adapted from HelioRa's MAIN-world getUserMedia interception.
// Telemetry only: native permission decisions remain with the browser.
(()=>{
  const report=permission=>window.postMessage({namespace:'heliora-nexus',kind:'permission',permission,userGesture:navigator.userActivation?.isActive===true},location.origin);
  const media=navigator.mediaDevices;if(!media)return;
  const original=media.getUserMedia?.bind(media);
  if(original)media.getUserMedia=function(constraints){if(constraints?.video)report('camera');if(constraints?.audio)report('microphone');return original(constraints);};
  const display=media.getDisplayMedia?.bind(media);if(display)media.getDisplayMedia=function(...args){report('screen');return display(...args);};
})();
