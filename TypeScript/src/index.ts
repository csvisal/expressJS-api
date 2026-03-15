import "dotenv/config"; // for being able to read env globally
import express, { Request, Response } from "express";
import { ConnectToDatabase, shop_db, productCollection, userCollection } from "./database";
import { CreateProductSchema, UpdateProductSchema } from "./product.schema";
import { ObjectId } from "mongodb";
import { hashPassword, comparePassword } from "./auth/auth.service";
import { LoginSchema, LoginInput, RegisterSchema } from "./auth/auth.schema";
import jwt from "jsonwebtoken";
import { requireAdmin, requireAuth } from "./middleware/auth.middleware";

const app = express();
const PORT: number = 5500;

app.use(express.json());
app.use(express.text());

ConnectToDatabase().then( async function processAPI() {

    console.log(
        `
        Database: ${shop_db.databaseName},\n
        Product Collection: ${productCollection.collectionName},
        JWT_SECRET: ${!!process.env.JWT_SECRET}
        `
    );

    // Product API
    app.get("/products", async function fetchProducts(request: Request, response: Response) {
        console.log("Processing fetch products...")
        try {
            const products = await productCollection.find().toArray();
            return response.status(202).json({
                products
            });
        } catch (error) {
            return response.status(500).json({
                error: error
            });
        }
    });

    app.post("/products", requireAuth, requireAdmin, async function addProduct(request: Request, response: Response) {
        try {
            console.log(`Current User: ${request.user?.email}`);
            const validateRegister = CreateProductSchema.strict().safeParse(request.body);
            if (!validateRegister.success) {
                return response.status(400).json({
                    error: "Invalid Data"
                });
            }

            const newProduct = validateRegister.data;
            // newProduct can be modified anywhere in JS or TS it does not care about top or bottom
            // when insertOne was called newProduct is also given an _id
            const addedProduct = await productCollection.insertOne(newProduct);

            if (!addedProduct.acknowledged) {
                return response.status(500).json({
                    error: "Failed to add product!"
                });
            }

            return response.status(201).json({
                message: "Product Added!",
                product: {
                    ...newProduct
                }
            });
        } catch (error) {
            return response.status(500).json({
                error: error
            });
        }
    });

    app.patch("/products/:id", requireAuth, requireAdmin, async function updateProduct(request: Request, response: Response) {
        try {
        
            const productId = request.params.id;    
            let productIdFormatted;
            try {
                productIdFormatted = new ObjectId(productId);
                console.log(`Product ID Found: ${productIdFormatted}`);
            } catch (error) {
                return response.status(400).json({
                    error: "Invalid ID"
                });
            }

            const validateUpdate = UpdateProductSchema.strict().safeParse(request.body);
            if (!validateUpdate.success) {
                return response.status(400).json({
                    error: "Invalid Update Data!"
                });
            }
            const updatedData = validateUpdate.data; 
            const updatedProduct = await productCollection.findOneAndUpdate(
                { _id: productIdFormatted },
                { $set: updatedData },
                { returnDocument: "after" }
            );
            if (!updatedProduct) {
                return response.status(400).json({
                    error: "Failed to update product!"
                });
            }

            return response.status(202).json({
                message: "Product Updated!",
                product: updatedProduct
            });

        } catch (error) {
            return response.status(500).json({
                error: error
            });
        }
    });

    app.delete("/products/:id", requireAuth, requireAdmin, async function deleteProduct(request: Request, response: Response) {
        try {
            const productId = request.params.id;

            let productIdFormatted;
            try {
                productIdFormatted = new ObjectId(productId);
                console.log(`Product ID for deletion: ${productIdFormatted}`);
            } catch (error) {
                return response.status(400).json({
                    error: "Invalid ID"
                });
            }

            const deletedProduct = await productCollection.findOneAndDelete(
                { _id: productIdFormatted },
            );
            if (!deleteProduct) {
                return response.status(404).json({
                    error: "Unable to delete. Product not found!"
                });
            }

            return response.status(202).json({
                message: "Product deleted!",
                deleted_product: deletedProduct
            });

        } catch (error) {
            return response.status(500).json({
                error: error
            });
        }
    });

    // Auth/User API
    app.post("/register", async function register(request: Request, response: Response) {
        
        try {
            const validateRegister = RegisterSchema.safeParse(request.body);
            if (!validateRegister.success) {
                return response.status(400).json({
                    error: "Failed to register, invalid Data!"
                });
            }

            const { email, password } = validateRegister.data;
            const hashedPassword = await hashPassword(password);
            // returns a promise await is very important
            const createUser = await userCollection.insertOne({
                email: email,
                password: hashedPassword,
                role: "user"
            });
            if (!createUser.insertedId) {
                return response.status(400).json({
                    error: "Failed to register user!"
                });
            }
            console.log(`New User Registered: ${email}`)
            return response.status(201).json({
                message: "New user registered!",
                user: {
                    id: createUser.insertedId,
                    email: email,
                    password: hashedPassword
                }
            });

        } catch (error) {
            return response.status(500).json({
                error: error
            });
        }
    });

    app.post("/auth/login", async function login(request: Request, response: Response) {
        try {
            const validateInput = LoginSchema.safeParse(request.body);
            if (!validateInput.success) {
                return response.status(400).json({
                    error: validateInput.error
                });
            }


            // this fetch value from the correct key
            // of validateInput does not have password and you made { password } it errors
            // so the { newVariable } must match the name of the key of the object
            const { email, password } = validateInput.data;
            // shortcut for:
            // const email = validateInput.data.email; + const password = validateInput.data.password;
            // yes you get 2 in one and you also get 2 new variables from it.

            const user = await userCollection.findOne(
                { email: email },
                // { email } is javascript syntax short for when the variable and the key has the same name,
                // so you have an email variable, u wrote email inside of a new object as a key even without value it's gonna pull its value from the variable "email"
                // { email : email } is better but in standards people might use just email
            );
            console.log(`User: ${user!.email}`);
            if (!user) {
                return response.status(401).json({
                    error: "Invalid Credentials"
                });
            }

            const verifyPassword = await comparePassword(password, user.password);
            if (!verifyPassword) {
                return response.status(401).json({
                    error: "Invalid Credentials"
                });
            }
            console.log(`Logged in: ${verifyPassword}`);

            // jwt.sign requires a secret with a must ( ! ) declaration
            // any string works not just process.env.JWT_SECRET
            const token = jwt.sign(
                {
                    userId: user._id,
                    email: user.email,
                    role: user.role
                },
                process.env.JWT_SECRET!,
                {
                    expiresIn: "1h"
                }
            );
            if (!token) {
                throw new Error("JWT Secret is missing!");
            }

            return response.status(202).json({
                message: "Login Success!",
                user: {
                    token: token,
                    ...user
                }
            });

        } catch (error) {
            return response.status(500).json({
                error: error
            });
        }
    });

    // Run the server
    app.listen(PORT, function runServer() {
        console.log(`Server running on http://localhost:${PORT}`);
    });
});


