const EventEmitter = require('events');

class ParcelEvents extends EventEmitter {}

// Single shared emitter instance across the backend process
module.exports = new ParcelEvents();
