// Demo tabs use sessionStorage, keeping ordinary local profiles untouched.
if(new URLSearchParams(location.search).get('demo')==='1')Object.defineProperty(window,'localStorage',{value:window.sessionStorage,configurable:true});
