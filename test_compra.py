from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.chrome.service import Service
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC
import time

# ====================== CONFIGURACIÓN ======================
# Cambia esta ruta según donde tengas el chromedriver
service = Service('./chromedriver')        # //// Ruta al chromedriver
driver = webdriver.Chrome(service=service)

# URL base de tu aplicación
BASE_URL = "http://localhost:3000"

# ====================== PRUEBA E2E ======================
def test_flujo_compra_completo():
    try:
        print("🚀 Iniciando Prueba E2E - Flujo de Compra Completo")

        # 1. Abrir la página principal
        driver.get(BASE_URL)
        print("✅ Página principal cargada")

        # Esperar a que carguen los productos
        wait = WebDriverWait(driver, 10)
        wait.until(EC.presence_of_element_located((By.CLASS_NAME, "producto")))

        # 2. Agregar 2 productos al carrito
        botones_agregar = driver.find_elements(By.TAG_NAME, "button")
        botones_agregar[0].click()   # Agrega primer producto
        time.sleep(1)
        botones_agregar[1].click()   # Agrega segundo producto
        print("✅ Se agregaron 2 productos al carrito")

        # 3. Ir al carrito
        driver.find_element(By.LINK_TEXT, "Carrito").click()
        time.sleep(2)
        print("✅ Entró al carrito")

        # 4. Verificar que hay productos en el carrito
        assert "Total" in driver.page_source, "No se muestra el total"
        print("✅ Total de compra visible")

        # 5. Vaciar carrito
        driver.find_element(By.CLASS_NAME, "btn-vaciar").click()
        time.sleep(1)
        alert = driver.switch_to.alert
        alert.accept()  # Acepta la confirmación
        time.sleep(2)
        print("✅ Carrito vaciado correctamente")

        # 6. Verificar que el carrito quedó vacío
        assert "vacío" in driver.page_source.lower(), "El carrito no se vació"
        print("✅ Prueba completada exitosamente 🎉")

    except Exception as e:
        print(f"❌ Error en la prueba: {e}")
    finally:
        driver.quit()

# ====================== EJECUTAR ======================
if __name__ == "__main__":
    test_flujo_compra_completo()