import express from 'express'
import mongoose from 'mongoose';
import Category from './models/Categories.js';
import Resource from './models/Lectures.js';
import { S3Client, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import 'dotenv/config'
const app = express()

import cors from "cors"
app.use(cors())
// The database is connected to the server globally 
await mongoose.connect('mongodb://127.0.0.1/ramkosh-media')
    .then(() => console.log("Connected!"))
    .catch((err) => console.error('Connection error:', err));

const s3 = new S3Client({
    region: process.env.B2_REGION,

    endpoint: process.env.B2_ENDPOINT,

    credentials: {
        accessKeyId: process.env.B2_ACCESS_KEY_ID,
        secretAccessKey: process.env.B2_SECRET_ACCESS_KEY,
    },

    forcePathStyle: true,
});
const toObjectKey = (key) => {
    const prefix = `${process.env.B2_BUCKET_NAME}/`
    const name = key.startsWith(prefix) ? key.slice(prefix.length) : key
    // Only URL-encoded keys contain %XX; in those, "+" stands for a space
    return /%[0-9A-F]{2}/i.test(name) ? decodeURIComponent(name.replace(/\+/g, " ")) : name
}
app.get("/",(req, res)=>{
   res.send("The Server is running...")
})

app.get("/api/category", async (req, res) => {
    try {

        const all_category = await Category.find({})
        res.status(201).json(all_category)
    }
    catch (error) {
        res.status.json({ error: error.message })
    }
})


app.get("/api/category/:category_name/:media_type", async (req, res) => {


    try {

        const all_content = await Resource.find({ categorySlug: req.params.category_name, "media.contentType": req.params.media_type }).lean()

        if ((all_content && req.params.media_type == "video")) {
            const VideoWithActiveURLs = await Promise.all(
                all_content.map(async (video) => {
                    const command = new GetObjectCommand({
                        Bucket: process.env.B2_BUCKET_NAME,
                        Key: toObjectKey(video.media.objectKey)
                    });

                    const signedUrl = await getSignedUrl(s3, command, {
                        expiresIn: 86400,
                    })

                    return { ...video, videourl: signedUrl }
                })
            )
            res.status(201).json(VideoWithActiveURLs)
        }
        else{
            all_content ? res.status(201).json(all_content) : res.status(204).json({message: "Data is yet not uploaded"})
        }

    }
    catch (error) {
        console.log({ error: error.message})
    }


})


app.listen(3000, () => {
    console.log('Server is running on http://localhost:3000')
})

