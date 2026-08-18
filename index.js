import dotenv from 'dotenv'
dotenv.config()
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './src/config/swagger.js';
import express from 'express'
import { dbconnect } from './database/dbConnection.js'
import cors from 'cors'
import cookieParser from 'cookie-parser';
import userRouter from './src/modules/user/user.routes.js';
import { AppError } from './src/utils/appError.js';
import { errMiddleware } from './src/middlewares/globalErrorHandling.js';
import courseRouter from './src/modules/course/course.routes.js';
import levelRouter from './src/modules/levels/level.routes.js';
import monthRouter from './src/modules/months/month.routes.js';
import sessionRouter from './src/modules/session/session.routes.js';
import contentRouter from './src/modules/content/content.routes.js';
import enrollmentRouter from './src/modules/enrollment/enrollment.routes.js';
import contentProgressRouter from './src/modules/contentProgress/contentProgress.routes.js';
import reviewRouter from './src/modules/reviews/review.routes.js';
import notificationRouter from './src/modules/notifications/notification.routes.js';
import systemSettingRouter from './src/modules/systemSettings/systemSetting.routes.js';
import morgan from 'morgan'; // Sprint 5 — HTTP request logging
const app = express()
app.use(cookieParser());
const allowedOrigins = process.env.ALLOWED_ORIGINS?.split(',') || [];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
}))
app.use(express.json())

// Serve uploaded static files
app.use('/uploads', express.static('uploads'))

// HTTP request logging — dev only
if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// Health check — used by monitoring tools and deployment pipelines
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
    }
  });
});
// Swagger UI — API documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/api/docs.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

app.use('/api/v1/user',userRouter)
app.use('/api/v1/course',courseRouter)
app.use('/api/v1/level',levelRouter)
app.use('/api/v1/month',monthRouter)
app.use('/api/v1/session',sessionRouter)
app.use('/api/v1/content',contentRouter)
app.use('/api/v1/enrollments',enrollmentRouter)
app.use('/api/v1/progress', contentProgressRouter)
app.use('/api/v1/reviews', reviewRouter)
app.use('/api/v1/notifications', notificationRouter)
app.use('/api/v1/settings', systemSettingRouter)
app.use((req, res,next) => {
    next(new AppError(`invalid url cant access qndPoint ${req.originalUrl}`, 404))
});
app.use(errMiddleware)
dbconnect();
if (process.env.NODE_ENV !== 'test') {
  app.listen(process.env.PORT || 5000, () => console.log(`Example app listening on port ${process.env.PORT || 5000}!`))
}
process.on('unhandledRejection',(err)=>{
    console.log("err",err);
})

// Export app for Supertest — Sprint 6
export default app;