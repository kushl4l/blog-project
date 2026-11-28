
require("dotenv").config();

const app = require("./app");
const connectToDB = require("./config/database");

const PORT = process.env.PORT || 8000;

const startServer = async () => {
    try {
        await connectToDB(process.env.MONGO_URI);

        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (err) {
        console.error("Failed to start server:", err);
        process.exit(1);
    }
};

startServer();
