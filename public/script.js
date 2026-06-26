// Variables globales
let carrito = [];

// Cargar productos desde el backend
async function cargarProductos() {
    try {
        const res = await fetch('/api/productos');
        const productos = await res.json();
        
        const contenedor = document.getElementById('productos');
        contenedor.innerHTML = '';

        productos.forEach(p => {
            contenedor.innerHTML += `
                <div class="producto">
                    <h3>${p.nombre}</h3>
                    <p>${p.descripcion}</p>
                    <p><strong>$${p.precio}</strong></p>
                    <button onclick="agregarAlCarrito(${p.id})">Agregar al carrito</button>
                </div>
            `;
        });
    } catch (error) {
        console.error("Error cargando productos", error);
    }
}

// Agregar producto al carrito
async function agregarAlCarrito(id) {
    try {
        await fetch(`/api/agregar/${id}`, { method: 'POST' });
        alert("¡Producto agregado al carrito!");
        actualizarContadorCarrito();
    } catch (error) {
        alert("Error al agregar el producto");
    }
}

// Actualizar contador del carrito
async function actualizarContadorCarrito() {
    try {
        const res = await fetch('/api/carrito');
        const data = await res.json();
        const countElement = document.getElementById('cart-count');
        if (countElement) countElement.textContent = data.cantidad_total || 0;
    } catch (error) {
        console.error("Error actualizando contador");
    }
}

// Cargar y mostrar el carrito en carrito.html
async function cargarCarrito() {
    try {
        const res = await fetch('/api/carrito');
        const data = await res.json();
        const contenedor = document.getElementById('carrito-contenido');
        const totalDiv = document.getElementById('total');

        if (!data.items || data.items.length === 0) {
            contenedor.innerHTML = "<p>Tu carrito está vacío</p>";
            totalDiv.innerHTML = "";
            return;
        }

        let html = `<table><tr><th>Producto</th><th>Cantidad</th><th>Precio</th><th>Subtotal</th></tr>`;
        
        data.items.forEach(item => {
            html += `
                <tr>
                    <td>${item.nombre}</td>
                    <td>${item.cantidad}</td>
                    <td>$${item.precio}</td>
                    <td>$${(item.precio * item.cantidad)}</td>
                </tr>
            `;
        });

        html += `</table>`;
        contenedor.innerHTML = html;
        totalDiv.innerHTML = `<strong>Total: $${data.total}</strong>`;
    } catch (error) {
        console.error("Error cargando carrito", error);
    }
}

// Vaciar carrito
async function vaciarCarrito() {
    if (confirm("¿Estás segura de vaciar todo el carrito?")) {
        await fetch('/api/vaciar');
        location.reload();
    }
}





// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    if (window.location.pathname.includes('carrito.html')) {
        cargarCarrito();
    } else {
        cargarProductos();
        actualizarContadorCarrito();
    }
});
// ==================== MEJORADO: CARGAR CARRITO ====================
async function cargarCarrito() {
    try {
        const res = await fetch('/api/carrito');
        const data = await res.json();
        const contenedor = document.getElementById('carrito-contenido');
        const totalDiv = document.getElementById('total');

        if (!data.items || data.items.length === 0) {
            contenedor.innerHTML = "<p class='carrito-vacio'>Tu carrito está vacío </p>";
            totalDiv.textContent = "Total: $0";
            return;
        }

        let html = `
            <table class="tabla-carrito">
                <thead>
                    <tr>
                        <th>Producto</th>
                        <th>Cantidad</th>
                        <th>Precio Unit.</th>
                        <th>Subtotal</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>`;

        data.items.forEach(item => {
            html += `
                <tr>
                    <td>${item.nombre}</td>
                    <td class="cantidad-control">
                        <button onclick="cambiarCantidad(${item.id}, -1)" class="btn-cantidad">-</button>
                        <span class="cantidad-num">${item.cantidad}</span>
                        <button onclick="cambiarCantidad(${item.id}, 1)" class="btn-cantidad">+</button>
                    </td>
                    <td>$${item.precio}</td>
                    <td>$${(item.precio * item.cantidad)}</td>
                    <td>
                        <button onclick="quitarProducto(${item.id})" class="btn-eliminar">Eliminar</button>
                    </td>
                </tr>`;
        });

        html += `</tbody></table>`;
        contenedor.innerHTML = html;
        totalDiv.textContent = `Total: $${data.total}`;

    } catch (error) {
        console.error("Error cargando carrito", error);
    }
}

// Cambiar cantidad (+ o -)
async function cambiarCantidad(id, cambio) {
    try {
        const res = await fetch('/api/carrito');
        const data = await res.json();
        const item = data.items.find(i => i.id === id);
        
        if (!item) return;

        let nuevaCantidad = item.cantidad + cambio;
        if (nuevaCantidad < 1) nuevaCantidad = 1;

        await fetch(`/api/carrito/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cantidad: nuevaCantidad })
        });

        cargarCarrito();           // Recargar solo el carrito
    } catch (error) {
        console.error("Error cambiando cantidad", error);
    }
}

// Quitar producto
async function quitarProducto(id) {
    if (confirm("¿Eliminar este producto del carrito?")) {
        await fetch(`/api/quitar/${id}`, { method: 'DELETE' });
        cargarCarrito();
    }
}

// Vaciar carrito
async function vaciarCarrito() {
    if (confirm("¿Estás segura de vaciar todo el carrito?")) {
        await fetch('/api/vaciar');
        cargarCarrito();
    }
}


// ====================== FORMULARIO DE PAGO ======================
function mostrarFormularioPago() {
    const totalElement = document.getElementById('total');
    const total = totalElement.textContent.replace('Total: $', '').trim();
    
    if (total === '0' || total === '') {
        alert("Tu carrito está vacío");
        return;
    }

    document.getElementById('modal-pago').style.display = 'flex';
}

function cerrarModal() {
    document.getElementById('modal-pago').style.display = 'none';
}

async function procesarPago() {
    const nombre = document.getElementById('nombre').value.trim();
    const tarjeta = document.getElementById('tarjeta').value.trim();
    const vencimiento = document.getElementById('vencimiento').value.trim();
    const cvv = document.getElementById('cvv').value.trim();

    if (!nombre || !tarjeta || !vencimiento || !cvv) {
        alert("Por favor completa todos los campos");
        return;
    }

    // Simulación de procesamiento
    alert(`✅ Pago realizado con éxito por $${document.getElementById('total').textContent.replace('Total: $', '')}\n\nGracias por tu compra, ${nombre}!`);

    // Vaciar carrito después del pago
    await fetch('/api/vaciar');
    cerrarModal();
    location.reload();   // Recarga la página
}