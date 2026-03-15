import { MongoClient } from "mongodb";

const uri = process.env.MONGO_URI as string;
// dotenv reads .env and puts them into process.env
// we don't import dotenv/config here because if we use database.ts inside another file it would duplicate
// also database.ts is just a utility file

export const client = new MongoClient(uri);

export async function ConnectToDatabase() {
    try {
        console.log("Connecting to MongoDB...");
        await client.connect();
        console.log(`Database connected successfully!`);

    } catch (error) {
        console.log(`Error: ${error}`);
    }
}
// Cluster0

// Database shop_db 
export const shop_db = client.db("shop_db");
// Collections =>
// Product Collection
export const productCollection = shop_db.collection("products");
// User
export const userCollection = shop_db.collection("users");