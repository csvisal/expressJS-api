import { ObjectId } from "mongodb";

declare global {
    namespace Express {
        interface Request {
            user? : {
                userId: ObjectId,
                email: string,
                role: string
            }
        }
    }
}

export{};