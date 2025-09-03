const mongoose = require('mongoose');

// This schema defines the 'control switch' for our architecture.
const SystemStateSchema = new mongoose.Schema({
    // A unique name to ensure we only ever have one state document
    singleton: { type: String, default: "morphlink_global_state", unique: true },
    // This field will be either "MONOLITH" or "MICROSERVICE"
    activeArchitecture: { type: String, required: true, default: "MONOLITH" }
});

const SystemStateModel = mongoose.model('SystemState', SystemStateSchema);
module.exports = { SystemStateModel };