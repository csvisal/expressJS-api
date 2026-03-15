import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { ObjectId } from "mongodb";

export function requireAuth(request: Request, response: Response, nextFunction: NextFunction) {
    const authHeader = request.headers.authorization;
    
    if (!authHeader) {
        return response.status(401).json({
            error: "Unauthorized"
        });
    }

    const token = authHeader.split(" ")[1];
    console.log(`Token: ${token}`);
    if (!token) {
        return response.status(401).json({
            error: "Unauthorized"
        });
    }

    try {
        const decodedToken = jwt.verify(token, process.env.JWT_SECRET!) as { userId: ObjectId, email: string, role: string};
        // jwt.verify returns as string or JwtPayload object,
        // ignore the parameters it is there so that jwt can verify the token that we are sending
        // remember the process is that we log in first and then gets a token and then take it to verification,
        // the token is extracted from request.headers.authorization.split(" ")[1]. ignore Bearer only take the token
        // then we jwt.verify(token, server-signature) (outputs) as an object
        console.log(`Decoded Token: ${decodedToken}`);
        
        request.user! = decodedToken!;
        nextFunction();
    } catch (error) {
        return response.status(401).json({
            error: "Invalid or Expired Token!"
        }) ;
    }
}

export async function requireAdmin(request: Request, response: Response, nextFunction: NextFunction) {
    if (!request.user) {
        return response.status(403).json({
            error: "403 | Unauthorized"
        });
    }

    if (request.user.role !== "admin") {
        return response.status(403).json({
            error: "403 | Unauthorized"
        });
    }

    nextFunction();
}