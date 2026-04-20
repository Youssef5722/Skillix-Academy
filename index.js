import express from 'express'
import { dbconnect } from './database/dbConnection.js'
import dotenv from 'dotenv'
import cors from 'cors'
import cookieParser from 'cookie-parser';
import userRouter from './src/modules/user/user.routes.js';
import { AppError } from './src/utils/appError.js';
import { errMiddleware } from './src/middlewares/globalErrorHandlling.js';
import courseRouter from './src/modules/course/course.routes.js';
import levelRouter from './src/modules/levels/level.routes.js';
import monthRouter from './src/modules/months/month.routes.js';
import sessionRouter from './src/modules/session/session.routes.js';
import contentRouter from './src/modules/content/content.routes.js';
import enrollmenRouter from './src/modules/enrollmen/enrollment.routes.js';
const app = express()
app.use(cookieParser());
app.use(cors())
dotenv.config()
app.use(express.json())
app.use('/api/v1/user',userRouter)
app.use('/api/v1/course',courseRouter)
app.use('/api/v1/level',levelRouter)
app.use('/api/v1/month',monthRouter)
app.use('/api/v1/session',sessionRouter)
app.use('/api/v1/content',contentRouter)
app.use('/api/v1/enrollments',enrollmenRouter)
app.use((req, res,next) => {
    next(new AppError(`invalid url cant access qndPoint ${req.originalUrl}`,400))
});
app.use(errMiddleware)
dbconnect()
app.get('/', (req, res) => res.send('Hello World!'))
app.listen(process.env.PORT, () => console.log(`Example app listening on port ${process.env.PORT}!`))
process.on('unhandledRejection',(err)=>{
    console.log("err",err);
})