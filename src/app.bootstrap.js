import { NODE_ENV, port } from '../config/config.service.js'
import { globalErrorHandling } from './common/utils/response/index.js'
import { authRouter, userRouter } from './modules/index.js'
import express from 'express'
import { connectDB } from './DB/index.js'
import {resolve} from 'node:path'
import { redisConnection } from './DB/index.js'
import { set } from './common/services/redis.service.js'
import { sendEmail } from './common/utils/index.js'

async function bootstrap() {
    const app = express()
    //convert buffer data
    app.use(express.json())
    // load static files
    app.use("/uploads",express.static(resolve("./uploads")))
    // db
    await connectDB()
    await redisConnection()

    await sendEmail({
        to:"mnaa35333@gmail.com",
        cc:"manmonmohamed1@gmail.com",
        bcc:"osamm388@gmail.com",
        subject:"TEST",
        html:"<h2>LOL</h2>"
    })
    console.log(await set({key :"user" ,value:50 , ttl:25}));

    
    //application routing
    app.get('/', (req, res) => res.send('Hello World!'))
    app.use('/auth', authRouter)
    app.use('/user', userRouter)



    //invalid routing
    app.use('{/*dummy}', (req, res) => {
        return res.status(404).json({ message: "Invalid application routing" })
    })

    //error-handling
    app.use(globalErrorHandling)
    
    app.listen(port, () => console.log(`Example app listening on port ${port}!`))
}
export default bootstrap