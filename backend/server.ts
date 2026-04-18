import app from './src/main';

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`✅ Server is running on port ${PORT}`);
    console.log(`📝 API Documentation: http://localhost:${PORT}/api/docs`);
});