import {panelInvitados} from './invitados.js'
import {marcar} from './marco.js'
import {icon} from './iconos.js'
import {iniciarPanel} from './panel-ia.js'

document.getElementById('volver').insertAdjacentHTML('afterbegin',icon('izq',16))
const propias=document.body.dataset.servidor?{invitados:['Invitados y créditos','credito',panelInvitados()]}:{}
iniciarPanel({propias,async pedir(datos){
 const r=await fetch('/api/panel',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)})
 const data=await r.json()
 if(!r.ok)throw Error(data.error)
 return data
}})()
marcar('admin')
