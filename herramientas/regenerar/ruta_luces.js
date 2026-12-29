// ---------- Ruta luces (29/12): a pie desde el hotel. Trazado © OpenStreetMap (OSRM) ----------
const RUTA_LUCES=[[53.348029,-6.236804],[53.34802,-6.236806],[53.347772,-6.23684],[53.347345,-6.2369],[53.347356,-6.238188],[53.347436,-6.239298],[53.347417,-6.239948],[53.347479,-6.240994],[53.347529,-6.241399],[53.347601,-6.243145],[53.347667,-6.244262],[53.347859,-6.245954],[53.34797,-6.248152],[53.34796,-6.249314],[53.348138,-6.251003],[53.348189,-6.254511],[53.348162,-6.255158],[53.347783,-6.257831],[53.347573,-6.258848],[53.347447,-6.259262],[53.347249,-6.259157],[53.347447,-6.259262],[53.347469,-6.259215],[53.347652,-6.259307],[53.348138,-6.259502],[53.348576,-6.259732],[53.349771,-6.260245],[53.3498,-6.260308],[53.349691,-6.260991],[53.349325,-6.263322],[53.350083,-6.264079],[53.350144,-6.263893],[53.350973,-6.264615],[53.350948,-6.265175],[53.350534,-6.266339],[53.350305,-6.266453],[53.349654,-6.266063],[53.350305,-6.266453],[53.350118,-6.267177],[53.348904,-6.266693],[53.347617,-6.266217],[53.347772,-6.264598],[53.347832,-6.264171],[53.34791,-6.263685],[53.34715,-6.263423],[53.346897,-6.263305],[53.346649,-6.26329],[53.346291,-6.26309],[53.345994,-6.262907],[53.345612,-6.262843],[53.34553,-6.264274],[53.345366,-6.264269],[53.34501,-6.26425],[53.345015,-6.26378],[53.344281,-6.263798],[53.344341,-6.262184],[53.344176,-6.262177],[53.34422,-6.260945],[53.343811,-6.260906],[53.343309,-6.259516],[53.343211,-6.259515],[53.342692,-6.259646],[53.342115,-6.259964],[53.341797,-6.260173],[53.341909,-6.260781],[53.342052,-6.261291],[53.341902,-6.261422],[53.342165,-6.262545],[53.342245,-6.262488],[53.34243,-6.263266],[53.341872,-6.263616]];
const RUTA_LUCES_PARADAS=[['The Samuel Hotel (salida)',53.348029,-6.236804],['O’Connell Bridge',53.347249,-6.259157],['O’Connell Street y The Spire',53.3498,-6.260308],['Henry Street',53.349654,-6.266063],['Ha’penny Bridge',53.346291,-6.26309],['Temple Bar',53.345367,-6.264221],['Grafton Street',53.342335,-6.259822],['South William Street (cena)',53.341872,-6.263616]];
function montarRutaLuces(){
  const mapa=mapaL, caja=document.getElementById('mapa');
  const barra=document.createElement('div');barra.className='botones';barra.style.margin='0 0 8px';
  barra.innerHTML='<button type="button" class="btn" id="btnLuces">✨ Ruta luces</button>';
  const info=document.createElement('p');info.style.cssText='font-size:.86rem;margin:0 0 8px';info.hidden=true;
  info.textContent='Unos 4,6 km, 1 h andando sin paradas. Toca los números. La vuelta al hotel no está incluida.';
  caja.parentNode.insertBefore(barra,caja);caja.parentNode.insertBefore(info,caja);
  const ruta=L.layerGroup(), otras=()=>[capaMarcas,capaLuas,capaBus];
  L.polyline(RUTA_LUCES,{color:'#14213D',weight:9,opacity:.9,interactive:false}).addTo(ruta);
  L.polyline(RUTA_LUCES,{color:'#FFC300',weight:5,interactive:false}).addTo(ruta);
  RUTA_LUCES_PARADAS.forEach((p,i)=>{
    L.marker([p[1],p[2]],{zIndexOffset:1500,icon:L.divIcon({className:'',iconSize:[26,26],iconAnchor:[13,13],popupAnchor:[0,-13],
      html:'<div style="box-sizing:border-box;width:26px;height:26px;border-radius:50%;background:#FFC300;border:2px solid #14213D;color:#14213D;font-weight:700;font-size:13px;line-height:22px;text-align:center">'+(i?i:'🏨')+'</div>'})})
      .bindPopup('<b>'+(i?i+'. ':'')+p[0]+'</b>').addTo(ruta);
  });
  const btn=barra.firstChild;
  btn.onclick=()=>{const ver=!mapa.hasLayer(ruta);
    mapa.closePopup();
    if(ver){otras().forEach(c=>c.remove());ruta.addTo(mapa);mapa.fitBounds(L.latLngBounds(RUTA_LUCES).pad(.08),{animate:false})}
    else{ruta.remove();otras().forEach(c=>c.addTo(mapa))}
    btn.textContent=ver?'✖️ Quitar ruta luces':'✨ Ruta luces';info.hidden=!ver;
  };
}
