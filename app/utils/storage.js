import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { Config } from "../config/config.js";

const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${Config.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: Config.R2_ACCESS_KEY_ID,
        secretAccessKey: Config.R2_SECRET_ACCESS_KEY,
    },
});

export const uploadToR2 = async (buffer, filename, contentType) => {
    try {
        const command = new PutObjectCommand({
            Bucket: Config.R2_BUCKET_NAME,
            Key: filename,
            Body: buffer,
            ContentType: contentType,
        });

        await s3.send(command);
        return `${Config.R2_PUBLIC_URL}/${filename}`;
    } catch (error) {
        console.error("R2 Upload Error:", error);
        throw error;
    }
};
