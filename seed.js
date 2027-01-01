import 'dotenv/config'; 
import Category from "./models/Categories.js";
import lectures from "./data/collection.js";
import categories from "./data/category.js";
import mongoose from "mongoose";
import Resource from "./models/Lectures.js";



await mongoose.connect(process.env.MONGO_DB_URI)
    .then(() => console.log("Connected!"))
    .catch((err) => console.error('Connection error:', err));

const Categoryseeding = async () => {
    try {

        await Category.insertMany(categories)
        console.log("The categories are added!")
    }
    catch (error) {
        console.log(`the error is ${error}`)
    }
}
const LectureSeeding = async () => {
    try {

        await Resource.insertMany(lectures)
        console.log("The Lectures are added!")
    }
    catch (error) {
        console.log(`the error is ${error}`)
    }
}

LectureSeeding();
Categoryseeding();