import 'dotenv/config'; // MUST be line 1 so .env loads before ./auth/google.js
import express from 'express';
import mongoose from 'mongoose';
import session from 'express-session';


import { S3Client, GetObjectCommand, RestoreRequest$ } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import passport from 'passport';
import Category from './models/Categories.js';
import Resource from './models/Lectures.js';
import './auth/google.js';

const app = express()
const port = process.env.PORT || 4000 
import cors from "cors"

app.use(cors());
app.set('trust proxy', 1);
app.use(
    session({
        secret: process.env.SESSION_SECRET || 'change-me',
        resave: false,
        saveUninitialized: false,
    })
);

app.use(passport.initialize())

app.use(passport.session())

// The database is connected to the server globally 
await mongoose.connect(process.env.MONGO_DB_URI) 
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
const ensureAuth = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }
    res.redirect('http://localhost:5173/Login')

};


app.get("/", (req, res) => {
    res.send("The Server is running...")
})

app.get("/api/category", async (req, res) => {
    try {

        const all_category = await Category.find({})
        res.status(201).json(all_category)
    }
    catch (error) {
        res.status(204).json({ error: error.message })
    }
})


app.get("/api/category/:category_name/:media_type", ensureAuth, async (req, res) => {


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
                        expiresIn: 7200,
                    })

                    return { ...video, videourl: signedUrl }
                })
            )
            res.status(201).json(VideoWithActiveURLs)
        }
        else {
            all_content ? res.status(201).json(all_content) : res.status(204).json({ message: "Data is yet not uploaded" })
        }

    }
    catch (error) {
        console.log({ error: error.message })
    }


})
app.get('/auth/google',
    passport.authenticate('google', { scope: ['profile', 'email'] }));

app.get(
  "/auth/google/callback",
  passport.authenticate("google", {
    failureRedirect: "https://ram-kosh-frontend.vercel.app/login?login=failed",
  }),
  (req, res) => {
    res.redirect("https://ram-kosh-frontend.vercel.app/login?login=success");
  }
)

app.post('/api/auth/logout',ensureAuth, (req, res) => {

    req.logout((err) => {

        if (err) {
            return res.status(500).json({
                message: 'Logout failed'
            });
        }

        req.session.destroy((err) => {

            if (err) {
                return res.status(500).json({
                    message: 'Session destruction failed'
                });
            }

            res.clearCookie('connect.sid');

            return res.status(200).json({
                message: 'Logout success'
            });

        });

    });

});

app.get("/api/auth/me", (req, res) => {

  if (!req.isAuthenticated()) {
    return res.status(401).json({ authenticated: false });
  }

  return res.json({ authenticated: true, user: req.user });
  
});


app.listen(3000, () => {
    console.log('Server is running on http://localhost:3000')
})

