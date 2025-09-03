const mongoose = require("mongoose");
require("dotenv").config();

const connect = () => {
    console.log("Attempting to connect to the database...");
    return mongoose.connect(process.env.DB_URL);
};

module.exports = connect;