export const errMiddleware=(err,req,res,next)=>{
    let status= err.statusCode || 500
    process.env.NODE_ENV === 'production' ?
        res.status(status).json({err:err.message}):
        res.status(status).json({err:err.message,stack :err.stack})
}
