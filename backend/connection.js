const mongoose = require("mongoose");
const dns = require("node:dns/promises");
dns.setServers(["1.1.1.1", "8.8.8.8"]);

const url =
  "mongodb+srv://consultpujasingh2005_db_user:sarvodayaa02@cluster0.xusgiph.mongodb.net/mydb?appName=Cluster0";
// asynchronous function- return promise object
mongoose
  .connect(url)
  .then((result) => {
    console.log("database connected");
  })
  .catch((err) => {
    console.log(err);
  });
