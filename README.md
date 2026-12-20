# ArteEmprende · León
[Catálogo](https://lsnoglos.github.io/ArteEmprende/) · HTML5, CSS y JavaScript, sin dependencias en el cliente.

Para ver localmente, ejecutar `python -m http.server 8123 -d site`. Las pruebas de interfaz en smoke.py usan Chrome y Playwright con la muestra inicial. Ejecutar `node test.mjs` para las reglas de publicación.

## Fuente y alcance
Proyecto de Graduación, UCC Campus León, 2026. Tabla 4 y fichas de observación para rubros y ubicaciones. Los 180 modelos son propuestas, no inventarios confirmados. Referencia histórica sobre almíbares de Yamila [El 19 Digital](https://www.el19digital.com/articulos/ver/75024-almibar-leones-una-delicia-que-enamora). Imágenes ilustrativas generadas con IA, compartidas por tipo de pieza. Sustituir por fotos autorizadas en site/imagenes usando nombres simples sin espacios.

## Configuración de la hoja privada (ya aplicada)
1. En un proyecto de Google Cloud habilitar Google Sheets API, IAM Service Account Credentials y Security Token Service. Crear una cuenta de servicio dedicada sin roles de proyecto y compartir únicamente la hoja como Lector con su correo.
2. Configurar [federación de identidades para GitHub Actions](https://github.com/google-github-actions/auth#workload-identity-federation-through-a-service-account) con emisor https://token.actions.githubusercontent.com y mapeos google.subject=assertion.sub, attribute.repository_id=assertion.repository_id. Restringir el proveedor con esta condición CEL.
```
assertion.repository_id == '1504532294' && assertion.repository_owner_id == '168380800' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == 'lsnoglos/ArteEmprende/.github/workflows/pages.yml@refs/heads/main'
```
3. Conceder roles/iam.workloadIdentityUser sobre esa cuenta solo al principalSet del pool dedicado terminado en /attribute.repository_id/1504532294. Proteger main y revisar cambios del flujo antes de incorporarlos.
4. El flujo .github/workflows/pages.yml incluye los identificadores del proveedor, de la cuenta y de la hoja. Son públicos y no otorgan acceso por sí solos. Mantener la hoja privada y evitar claves JSON.
5. GitHub Actions lee la hoja con credenciales temporales al publicar main y cada hora al minuto 17, sujeto a la disponibilidad de los ejecutores. Para actualizar antes, abrir [Actions](https://github.com/lsnoglos/ArteEmprende/actions/workflows/pages.yml), elegir Run workflow y seleccionar main. La copia del repositorio sirve para pruebas locales. El despliegue la reemplaza con los datos de la hoja dentro del artefacto de Pages. Ante error no se sobrescribe la publicación anterior. Para retirar datos urgentes, ejecutar manualmente y verificar el resultado.

## Edición
Mantener encabezados y orden. En Negocios asignar ID único, nombre, dirección, rubro e imagen. En Productos enlazar ID negocio y asignar otro ID único. Usar letras minúsculas sin tildes, números y guiones para los ID. Usar Visible = Sí para publicar. Solo un número autorizado con Publicar número = Sí se incluirá en el JSON público. Todo número usado en WhatsApp resulta visible al visitante. Evitar datos internos en las columnas públicas. Guía contiene el índice de imágenes.

## Precios y ofertas
En Productos, I es el precio normal en córdobas. J recibe un porcentaje entero de 0 a 100 (escribir 20, sin el signo). K recibe el último día de promoción como fecha. El enlace a WhatsApp añade el porcentaje solo durante la promoción. El catálogo mantiene el precio normal si falta el vencimiento o el descuento. Sin precio muestra «Consultar precio». Los cambios llegan con la sincronización y la promoción vence a medianoche de Nicaragua aunque no haya otro despliegue.

## Fotos en Google Drive
Subir el archivo directamente a la carpeta de ArteEmprende. En Productos E o Negocios G pegar el enlace de Drive como texto, el ID o el nombre único del archivo. Para actualizarlo conservando el enlace, subir una nueva versión en Drive. La portada usa el nombre 16-portada-arteemprende. Los nombres originales 0.webp a 15.webp siguen funcionando como alias. La búsqueda por nombre también admite una extensión distinta si la coincidencia es única.

Compartir solo la carpeta con la cuenta de servicio como Lector y habilitar Drive API en el proyecto. La publicación procesa solo las imágenes seleccionadas por filas visibles y la portada. Las fotos elegidas pasan a ser públicas como copias WebP sin metadatos. El sitio no necesita iniciar sesión. No pegar enlaces que contengan información privada en otras columnas.

Se admiten JPG, PNG, WebP, GIF (primer fotograma), AVIF y TIFF. BMP y HEIC dependen de ImageMagick y sus códecs en el ejecutor. Hasta 25 MiB por archivo y 50 megapíxeles en el decodificador principal. No se importan carpetas anidadas, accesos directos, PDF ni SVG externos. Archivos incompatibles o inaccesibles usan una imagen local de respaldo. Revisar el paso node sync.mjs para conocer el total procesado.
