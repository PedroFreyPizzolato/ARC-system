import { useRef, useState } from 'react'
import { FB_CFG } from '../cloud/firebase'
import { savedSync } from '../campaign/campaign'
import type { CampaignApi } from '../campaign/useCampaign'

// Rodapé de sincronização e modal do Firebase (V3 #syncBar e #fbSetupModal, :3226-3262).
export default function CampaignBar({ campaign }: { campaign: CampaignApi }) {
  const { view } = campaign
  const [init] = useState(savedSync)
  const [room, setRoom] = useState(init.room)
  const [name, setName] = useState(init.name)
  const [modal, setModal] = useState(false)
  const roomRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)

  const connect = () => {
    const miss = campaign.connect(room, name)
    if (miss === 'config') setModal(true)
    else if (miss === 'room') roomRef.current?.focus()
    else if (miss === 'name') nameRef.current?.focus()
  }

  return (
    <>
      <div className="sync-bar" id="syncBar">
        <div className={'sync-dot ' + view.state} id="syncDot"></div>
        <span className="sync-lbl" id="syncLbl">{view.msg}</span>
        <span className="sync-pid" id="syncPidDisp">{view.pid}</span>
        <input
          className="sync-inp"
          id="syncRoomInp"
          ref={roomRef}
          placeholder="CÓDIGO DA CAMPANHA"
          maxLength={20}
          style={{ textTransform: 'uppercase' }}
          value={room}
          onChange={(e) => setRoom(e.target.value)}
        />
        <input
          className="sync-inp"
          id="syncPlayerNameInp"
          ref={nameRef}
          placeholder="SEU NOME (apelido)"
          maxLength={24}
          style={{ width: 160 }}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button className="sync-btn" onClick={connect}>[ CONECTAR ]</button>
        <button
          className="sync-btn red"
          id="syncDisconnectBtn"
          style={view.connected ? undefined : { display: 'none' }}
          onClick={campaign.disconnect}
        >
          [ DESCONECTAR ]
        </button>
      </div>

      {modal && (
        <div className="fb-modal-ov" id="fbSetupModal">
          <div className="fb-modal">
            <div className="fb-modal-tag">[ CONFIGURAÇÃO FIREBASE ]</div>
            <div className="fb-modal-title">Conectar ao Firebase</div>
            <div className="fb-modal-sub">
              Cole aqui as credenciais do seu projeto Firebase.<br />
              Acesse <strong style={{ color: 'var(--blue)' }}>console.firebase.google.com</strong> → Configurações do
              Projeto → Seus apps → SDK de configuração.
            </div>
            <div className="fb-field"><span className="fb-lbl">API KEY</span><input className="fb-inp" id="fb_apiKey" defaultValue={FB_CFG.apiKey} placeholder="AIzaSy..." /></div>
            <div className="fb-field"><span className="fb-lbl">AUTH DOMAIN</span><input className="fb-inp" id="fb_authDomain" defaultValue={FB_CFG.authDomain} placeholder="seu-projeto.firebaseapp.com" /></div>
            <div className="fb-field"><span className="fb-lbl">DATABASE URL</span><input className="fb-inp" id="fb_databaseURL" defaultValue={FB_CFG.databaseURL} placeholder="https://seu-projeto-default-rtdb.firebaseio.com" /></div>
            <div className="fb-field"><span className="fb-lbl">PROJECT ID</span><input className="fb-inp" id="fb_projectId" defaultValue={FB_CFG.projectId} placeholder="seu-projeto" /></div>
            <div className="fb-acts">
              <button
                className="sync-btn"
                style={{ borderColor: 'rgba(255,255,255,.18)', color: 'rgba(255,255,255,.4)' }}
                onClick={() => setModal(false)}
              >
                CANCELAR
              </button>
              <button
                className="sync-btn"
                onClick={() => {
                  setModal(false)
                  campaign.saveConfig()
                }}
              >
                [ SALVAR & CONECTAR ]
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
