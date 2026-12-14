// Shared application state and DOM lookup.
const $ = id => document.getElementById(id), assets = [];
let active = null, timer = null, busy = false, serial = 0;
const encoder = new TextEncoder();
