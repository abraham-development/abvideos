let cantidad = 1
function agregarEscena() {
  cantidad += 1
  document.querySelector('[role="status"]').textContent = cantidad + ' escenas'
}
document.querySelector('button').addEventListener('click', agregarEscena)
