import { 
    doc, setDoc, updateDoc, increment, collection, addDoc, serverTimestamp, getDoc, getDocs 
} from "https://www.gstatic.com/firebasejs/12.15.0/firebase-firestore.js";

// --- LÓGICA DE REGISTRO ---
export async function registrarUsuario(db, dni, nombre, apellido, telefono, tipoDoc, fecha) {
    try {
        const idUnico = `${tipoDoc}_${dni}`;
        const docRef = doc(db, "usuarios", idUnico);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
            document.getElementById('modal-error-registro').style.display = 'flex';
            return;
        }
        await setDoc(docRef, { nombre, apellido, numeroDocumento: dni, tipoDocumento: tipoDoc, telefono, fechaNacimiento: fecha, puntos: 10, fechaRegistro: serverTimestamp() });
        document.getElementById('modal-exito-registro').style.display = 'flex';
    } catch (error) { console.error(error); alert("Error: " + error.message); }
}

// --- LÓGICA DE CANJE ---
export async function canjearPuntos(db, dni, cantidad) {
    try {
        const usuarioRef = doc(db, "usuarios", dni);
        const userSnap = await getDoc(usuarioRef);
        if (!userSnap.exists()) { alert("Usuario no encontrado."); return; }
        const data = userSnap.data();
        if ((data.puntos || 0) < cantidad) { alert("Puntos insuficientes."); return; }
        await updateDoc(usuarioRef, { puntos: increment(-cantidad) });
        await addDoc(collection(db, "usuarios", dni, "historial"), { tipo: "Canje", cantidad: cantidad, fecha: serverTimestamp() });
        alert("Canje exitoso."); location.reload();
    } catch (error) { console.error(error); }
}

// --- LÓGICA DE ADMINISTRADOR ---
export async function listarTodos(db) {
    const tbody = document.getElementById('tabla-usuarios');
    if (!tbody) return;
    tbody.innerHTML = "";
    const snap = await getDocs(collection(db, "usuarios"));
    snap.forEach((d) => {
        const u = d.data();
        tbody.innerHTML += `<tr onclick="window.toggleHistorial('${d.id}')" style="cursor:pointer;"><td>${u.nombre}</td><td>${u.apellido}</td><td>${u.numeroDocumento}</td><td>${u.puntos || 0}</td></tr><tr id="hist-${d.id}" style="display:none;"><td colspan="4" id="contenido-${d.id}" style="padding:10px;">Cargando...</td></tr>`;
    });
}

export async function buscarCliente(db) {
    const dni = document.getElementById('search-dni').value;
    const tipo = document.getElementById('search-tipo').value;
    const idUnico = `${tipo}_${dni}`;
    const docSnap = await getDoc(doc(db, "usuarios", idUnico));
    const tbody = document.getElementById('tabla-usuarios');
    if (!tbody) return;
    tbody.innerHTML = "";
    if (docSnap.exists()) {
        const u = docSnap.data();
        tbody.innerHTML = `<tr onclick="window.toggleHistorial('${idUnico}')" style="cursor:pointer; background: rgba(4, 85, 55, 0.2);"><td>${u.nombre}</td><td>${u.apellido}</td><td>${u.numeroDocumento}</td><td>${u.puntos || 0}</td></tr><tr id="hist-${idUnico}" style="display:none;"><td colspan="4" id="contenido-${idUnico}" style="padding:10px;">Cargando...</td></tr>`;
    } else { alert("Usuario no encontrado"); }
}

export function limpiarBusqueda(db) { document.getElementById('search-dni').value = ""; listarTodos(db); }

// --- HISTORIAL ---
export async function toggleHistorial(idUnico) {
    const row = document.getElementById(`hist-${idUnico}`);
    const contenido = document.getElementById(`contenido-${idUnico}`);
    if (!row) return;
    if (row.style.display === "none" || row.style.display === "") {
        row.style.display = "table-row";
        try {
            const histSnap = await getDocs(collection(window.db, "usuarios", idUnico, "historial"));
            let html = "<ul style='list-style:none;'>";
            histSnap.forEach(h => {
                const data = h.data();
                const esCanje = data.tipo === "Canje";
                const color = esCanje ? "#ff4d4d" : "#04d382";
                const f = data.fecha ? data.fecha.toDate() : new Date();
                html += `<li style='color:${color}'>${esCanje ? '-' : '+'}${data.cantidad} pts - ${f.toLocaleDateString()} ${f.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</li>`;
            });
            contenido.innerHTML = histSnap.empty ? "Sin historial" : html + "</ul>";
        } catch (e) { contenido.innerHTML = "Error al cargar."; }
    } else { row.style.display = "none"; }
}

// --- LÓGICA DE ESCÁNER Y VINCULACIONES ---
window.abrirScanner = () => {
    document.getElementById('modal-scanner').style.display = 'flex';
    const html5QrCode = new window.Html5Qrcode("reader");
    html5QrCode.start({ facingMode: "environment" }, { fps: 10, qrbox: 250 }, async (txt) => {
        if (txt === "SUMAR_10_PUNTOS") {
            await html5QrCode.stop();
            const dni = new URLSearchParams(window.location.search).get('dni');
            await updateDoc(doc(window.db, "usuarios", dni), { puntos: increment(10) });
            await addDoc(collection(window.db, "usuarios", dni, "historial"), { tipo: "QR Universal", cantidad: 10, fecha: serverTimestamp() });
            location.reload();
        }
    });
};

window.cerrarScanner = () => { document.getElementById('modal-scanner').style.display = 'none'; };

// VINCULACIÓN GLOBAL
window.toggleHistorial = toggleHistorial;
window.listarTodos = listarTodos;
window.buscarCliente = buscarCliente;
window.limpiarBusqueda = limpiarBusqueda;
window.registrarUsuario = registrarUsuario;
window.canjearPuntos = canjearPuntos;