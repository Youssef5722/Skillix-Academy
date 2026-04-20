import mongoose from "mongoose";



export function dbconnect() {
    mongoose.connect(process.env.MONGO_URL).then(()=>{
        console.log("database connected");
        
    })
    .catch((err)=>console.log('database error',err))
}