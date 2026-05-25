import { connectDB } from "./config/db.js";
import app from "./app.js";



// database connection
connectDB();

// start server

 const PORT = process.env.PORT || 4000;

 const server  = app.listen(PORT, () =>{
    console.log(`server is running on port ${PORT}`);
 })


 // error handling 

    process.on("unhandledRejection",(err) => {
        console.log(`Unhandled Rejection: ${err.message}`);
        server.close(() => process.exit(1));
    });

     process.on("uncaughtException",(err) => {
        console.log(`Uncaught Exception: ${err.message}`);
         process.exit(1);
    });

   
   export default server;