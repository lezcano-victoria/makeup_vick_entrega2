const express = require('express');                    
const session = require('express-session');           
const path = require('path');                         
const sqlite3 = require('sqlite3').verbose();         
const swaggerJsdoc = require('swagger-jsdoc');        // //// Importa swagger-jsdoc para generar la documentación
const swaggerUi = require('swagger-ui-express');      // //// Importa swagger-ui-express para mostrar la interfaz visual


const app = express();                                
const port = 3000;                                    


// ====================== MIDDLEWARE ======================
app.use(express.json());                              
app.use(express.urlencoded({ extended: true }));      
app.use(express.static('public'));                    


// Sesiones
app.use(session({                                     
    secret: 'makeup_vick_secret_key_2026',            
    resave: false,                                    
    saveUninitialized: true                           
}));


// ====================== CONFIGURACIÓN SWAGGER ======================
const swaggerOptions = {
    definition: {
        openapi: '3.0.0',                             // //// Versión de OpenAPI
        info: {
            title: 'Makeup Vick API',
            description: 'API RESTful para gestión de carrito de compras de maquillaje',
            version: '1.0.0',
            contact: {
                name: 'Vicki',
                email: 'lezcanovictoria034@ejemplo.com'
            }
        },
        servers: [
            { url: `http://localhost:${port}` }
        ]
    },
    apis: ['./app.js']                                // //// Archivos donde buscar los comentarios de documentación
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);


// ====================== BASE DE DATOS SQLITE ======================
const db = new sqlite3.Database('./database.db');     


db.serialize(() => {                                  
    db.run(`CREATE TABLE IF NOT EXISTS productos (
        id INTEGER PRIMARY KEY,
        nombre TEXT,
        descripcion TEXT,
        precio INTEGER
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS carrito (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        producto_id INTEGER,
        cantidad INTEGER,
        FOREIGN KEY(producto_id) REFERENCES productos(id)
    )`);
});

db.get("SELECT COUNT(*) as count FROM productos", (err, row) => {
    if (row.count === 0) {
        const productosIniciales = [
            [1, "Base Líquida Matte", "Cobertura media-alta, duración 12hs", 8500],
            [2, "Corrector Full Coverage", "Alta cobertura, anti ojeras", 6200],
            [3, "Paleta de Sombras 12 Tonos", "Tonos neutros y vibrantes", 12400],
            [4, "Máscara de Pestañas Volumen", "Efecto pestañas postizas", 4900],
            [5, "Labial Mate Líquido", "Fórmula vegana, larga duración", 5200],
            [6, "Rubor en Polvo", "Acabado natural, varios tonos", 4800]
        ];
        const stmt = db.prepare("INSERT INTO productos VALUES (?, ?, ?, ?)");
        productosIniciales.forEach(p => stmt.run(p));
        stmt.finalize();
        console.log("✅ Productos iniciales cargados");
    }
});


// ====================== RUTAS API CON DOCUMENTACIÓN SWAGGER ======================

/**
 * @swagger
 * /api/productos:
 *   get:
 *     summary: Listar todos los productos disponibles
 *     tags: [Productos]
 *     responses:
 *       200:
 *         description: Lista de productos
 */
app.get('/api/productos', (req, res) => {             
    db.all("SELECT * FROM productos", [], (err, rows) => {
        res.json(rows);
    });
});

/**
 * @swagger
 * /api/carrito:
 *   get:
 *     summary: Obtener el contenido del carrito
 *     tags: [Carrito]
 *     responses:
 *       200:
 *         description: Información del carrito
 */
app.get('/api/carrito', (req, res) => {               
    db.all(`SELECT p.*, c.cantidad FROM carrito c JOIN productos p ON c.producto_id = p.id`, 
        [], (err, rows) => {
            const total = rows.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
            res.json({
                items: rows,
                total: total,
                cantidad_total: rows.reduce((sum, item) => sum + item.cantidad, 0)
            });
    });
});

/**
 * @swagger
 * /api/agregar/{id}:
 *   post:
 *     summary: Agregar un producto al carrito
 *     tags: [Carrito]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Producto agregado
 *       404:
 *         description: Producto no encontrado
 */
app.post('/api/agregar/:id', (req, res) => {          
    const id = parseInt(req.params.id);
    
    db.get("SELECT * FROM productos WHERE id = ?", [id], (err, producto) => {
        if (!producto) return res.status(404).json({ error: "Producto no encontrado" });

        db.get("SELECT * FROM carrito WHERE producto_id = ?", [id], (err, item) => {
            if (item) {
                db.run("UPDATE carrito SET cantidad = cantidad + 1 WHERE producto_id = ?", [id]);
            } else {
                db.run("INSERT INTO carrito (producto_id, cantidad) VALUES (?, 1)", [id]);
            }
            res.json({ mensaje: `${producto.nombre} agregado al carrito` });
        });
    });
});

/**
 * @swagger
 * /api/quitar/{id}:
 *   delete:
 *     summary: Eliminar un producto del carrito
 *     tags: [Carrito]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 */
app.delete('/api/quitar/:id', (req, res) => {         
    db.run("DELETE FROM carrito WHERE producto_id = ?", [req.params.id], () => {
        res.json({ mensaje: "Producto eliminado del carrito" });
    });
});

app.get('/api/vaciar', (req, res) => {                
    db.run("DELETE FROM carrito", () => {
        res.json({ mensaje: "Carrito vaciado" });
    });
});

// ====================== ACTUALIZAR CANTIDAD ======================
/**
 * Actualizar la cantidad de un producto en el carrito
 */
app.put('/api/carrito/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const { cantidad } = req.body;                     // Recibe la nueva cantidad desde el frontend

    if (cantidad < 1) {
        return res.status(400).json({ error: "La cantidad debe ser al menos 1" });
    }

    db.run("UPDATE carrito SET cantidad = ? WHERE producto_id = ?", 
        [cantidad, id], 
        function(err) {
            if (err) return res.status(500).json({ error: "Error al actualizar" });
            if (this.changes === 0) return res.status(404).json({ error: "Producto no encontrado en el carrito" });
            
            res.json({ mensaje: "Cantidad actualizada correctamente" });
        }
    );
});



// ====================== SWAGGER UI ======================
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));  // //// Ruta para ver la documentación visual


// ====================== RUTAS WEB ======================
app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/carrito', (req, res) => res.sendFile(path.join(__dirname, 'public', 'carrito.html')));


app.listen(port, () => {                              
    console.log(`🚀 Servidor corriendo en http://localhost:${port}`);
    console.log(`📚 Documentación Swagger: http://localhost:${port}/api-docs`);
    console.log(`📊 Base de datos SQLite activa`);
});