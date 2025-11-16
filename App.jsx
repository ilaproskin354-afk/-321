
import React, { useEffect, useState } from 'react';
import promos from './promos.json';

const START_BALANCE = 10000000;
const SUPPORT_TG = "https://t.me/Genesisacc"; // kept as link but app is offline

function uid(){ return Math.random().toString(36).slice(2,9); }
function load(){ try{ return JSON.parse(localStorage.getItem('vc_offline_state')||'{}'); } catch(e){ return {}; } }
function save(s){ localStorage.setItem('vc_offline_state', JSON.stringify(s)); }
function usePersistent(key, initial){ const [state, setState] = useState(()=>{ const s = load(); return s[key] ?? initial; }); useEffect(()=>{ const s = load(); s[key] = state; save(s); }, [key, state]); return [state, setState]; }

export default function App(){
  const [users, setUsers] = usePersistent('users', []);
  const [currentId, setCurrentId] = usePersistent('currentId', null);
  const [logs, setLogs] = usePersistent('logs', []);
  const [promoList] = useState(promos);

  useEffect(()=>{
    if(users.length === 0){
      const u = { id: uid(), name: 'Игрок', balance: START_BALANCE };
      setUsers([u]);
      setCurrentId(u.id);
      pushLog('Создан гость с балансом ' + format(START_BALANCE));
    }
  }, []);

  const current = users.find(u => u.id === currentId) || null;
  const pushLog = (txt) => setLogs(prev => [{ id: Date.now(), txt }, ...prev].slice(0, 500));
  const updateUser = (id, patch) => setUsers(prev => prev.map(u => u.id === id ? { ...u, ...patch } : u));
  const adjust = (id, delta, reason) => { updateUser(id, { balance: Math.max(0, (users.find(x=>x.id===id)?.balance||0) + delta) }); pushLog((users.find(x=>x.id===id)?.name||'Игрок') + (delta>=0 ? ' получил ' : ' потратил ') + Math.abs(delta) + ' — ' + (reason||'')); }

  const createAccount = (name) => { const u = { id: uid(), name: name || ('Игрок' + Math.floor(Math.random()*999)), balance: START_BALANCE }; setUsers(prev => [u, ...prev]); setCurrentId(u.id); pushLog('Создан аккаунт ' + u.name); }

  const redeemPromo = (code) => {
    if(!current) return alert('Выберите аккаунт');
    const p = promoList.find(x => x.code === code.trim().toUpperCase());
    if(!p) return alert('Промокод не найден');
    const usedKey = 'used_promos_' + current.id;
    const used = JSON.parse(localStorage.getItem(usedKey) || '[]');
    if(used.includes(p.code)) return alert('Вы уже использовали этот промокод');
    updateUser(current.id, { balance: current.balance + p.amount });
    used.push(p.code); localStorage.setItem(usedKey, JSON.stringify(used));
    pushLog('Промокод ' + p.code + ' активирован, +' + p.amount);
    alert('Промокод активирован: +' + p.amount);
  }

  const resetDemo = () => { if(!confirm('Сбросить демо?')) return; localStorage.removeItem('vc_offline_state'); location.reload(); }

  return (
    <div className="app">
      <header className="header">
        <div className="logo"><div className="brand">Full Casino — Offline Demo</div></div>
        <div style={{display:'flex', gap:10, alignItems:'center'}}>
          <div className="card small">{current ? (current.name + ': ' + current.balance.toLocaleString('ru-RU') + ' ₽') : 'Не выбран'}</div>
          <div className="card small"><a href={SUPPORT_TG} target="_blank" rel="noreferrer">Поддержка в Telegram</a></div>
        </div>
      </header>

      <div className="grid">
        <main>
          <div className="games">
            <div className="card">
              <h3>Игры</h3>
              <div className="games-grid">
                <div className="card"><Slots current={current} onResult={(d,t)=>adjust(current.id,d,t)} /></div>
                <div className="card"><Roulette current={current} onResult={(d,t)=>adjust(current.id,d,t)} /></div>
                <div className="card"><Blackjack current={current} onResult={(d,t)=>adjust(current.id,d,t)} /></div>
                <div className="card"><Dice current={current} onResult={(d,t)=>adjust(current.id,d,t)} /></div>
              </div>
            </div>

            <div className="card" style={{marginTop:10}}>
              <h4>Промокод</h4>
              <PromoBox onRedeem={redeemPromo} list={promoList} />
            </div>
          </div>
        </main>

        <aside>
          <div className="card">
            <h4>Профиль / Аккаунты</h4>
            <AccountPanel users={users} current={current} onCreate={createAccount} onSwitch={(id)=>setCurrentId(id)} onUpdate={updateUser} />
            <div style={{marginTop:10}}>
              <h4>История (последние события)</h4>
              <div className="log">{logs.map(l => <div key={l.id}>{new Date(l.id).toLocaleString()}: {l.txt}</div>)}</div>
            </div>
            <div style={{marginTop:10}} className="small">Демо — локальное хранилище. Нет внешних зависимостей.</div>
            <div style={{marginTop:10}}><button className="btn" onClick={resetDemo}>Сброс демо</button></div>
          </div>
        </aside>
      </div>
    </div>
  );
}

/* Components */

function format(n){ return n.toLocaleString('ru-RU'); }

function Slots({current, onResult}){
  const [bet, setBet] = useState(100000);
  const [reels, setReels] = useState(['?','?','?']);
  const symbols = ['🍒','🍋','🔔','🍉','⭐','7'];
  const spin = () => {
    if(!current) return alert('Выберите аккаунт');
    if(current.balance < bet) return alert('Недостаточно средств');
    setReels(['...','...','...']);
    setTimeout(()=>{
      const res = [symbols[Math.floor(Math.random()*symbols.length)], symbols[Math.floor(Math.random()*symbols.length)], symbols[Math.floor(Math.random()*symbols.length)] ];
      setReels(res);
      const unique = new Set(res).size;
      let win = 0;
      if(unique === 1) win = bet * 10;
      else if(unique === 2) win = bet * 2;
      const delta = win - bet;
      onResult(delta, 'Слоты: ставка ' + bet + ', выигрыш ' + win);
    }, 700);
  };

  return (
    <div>
      <div style={{fontWeight:700}}>Слоты</div>
      <div style={{display:'flex', gap:8, marginTop:8}}>{reels.map((r,i)=> <div key={i} className="reel">{r}</div>)}</div>
      <div style={{marginTop:8}}><input className="input" type="number" value={bet} onChange={e=>setBet(Number(e.target.value))} /> <button className="btn" onClick={spin}>Спин</button></div>
    </div>
  );
}

function Roulette({current, onResult}){
  const [bet, setBet] = useState(100000);
  const [choice, setChoice] = useState('red');
  const spin = () => {
    if(!current) return alert('Выберите аккаунт');
    if(current.balance < bet) return alert('Недостаточно средств');
    const r = Math.floor(Math.random()*37);
    const reds = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
    const color = r===0 ? 'green' : (reds.includes(r) ? 'red' : 'black');
    const win = (choice === 'number' ? (Math.random() < 1/37 ? bet*35 : 0) : (choice === color ? bet : 0));
    const delta = win - bet;
    setTimeout(()=> onResult(delta, 'Рулетка: ' + r + ' (' + color + ') — выигрыш ' + win), 800);
  };
  return (
    <div>
      <div style={{fontWeight:700}}>Рулетка</div>
      <div style={{marginTop:8}}><select className="input" value={choice} onChange={e=>setChoice(e.target.value)}><option value="red">Красное</option><option value="black">Чёрное</option><option value="green">Ноль</option><option value="number">Число (1/37)</option></select></div>
      <div style={{marginTop:8}}><input className="input" type="number" value={bet} onChange={e=>setBet(Number(e.target.value))} /> <button className="btn" onClick={spin}>Крутить</button></div>
    </div>
  );
}

function Blackjack({current, onResult}){
  const [bet, setBet] = useState(100000);
  const [status, setStatus] = useState('idle');
  const [player, setPlayer] = useState([]);
  const [dealer, setDealer] = useState([]);

  const newCard = ()=> Math.floor(Math.random()*10)+1;
  const sum = (h)=> h.reduce((a,b)=>a+b,0);

  const deal = ()=>{
    if(!current) return alert('Выберите аккаунт');
    if(current.balance < bet) return alert('Недостаточно средств');
    setPlayer([newCard(), newCard()]);
    setDealer([newCard(), newCard()]);
    setStatus('playing');
  };
  const hit = ()=> setPlayer(p=>{ const next=[...p,newCard()]; if(sum(next)>21) endRound(next); return next; });
  const stand = ()=> endRound(player);

  const endRound = (pHand)=>{
    const p = sum(pHand || player);
    let d = sum(dealer);
    while(d < 17) d += newCard();
    let win = 0;
    if(p>21) win = 0;
    else if(d>21 || p> d) win = bet * 1.5;
    else if(p === d) win = 0;
    else win = 0;
    const delta = Math.round(win - bet);
    onResult(delta, 'Blackjack: ставка ' + bet + ', выигрыш ' + Math.round(win));
    setStatus('idle'); setPlayer([]); setDealer([]);
  };

  return (
    <div>
      <div style={{fontWeight:700}}>Blackjack</div>
      <div style={{marginTop:8}}>Игрок: {player.join(', ')} ({sum(player)})</div>
      <div>Дилер: {dealer.join(', ')} ({sum(dealer)})</div>
      <div style={{marginTop:8}}><input className="input" type="number" value={bet} onChange={e=>setBet(Number(e.target.value))} /> <button className="btn" onClick={deal}>Раздать</button></div>
      {status === 'playing' && <div style={{marginTop:8}}><button className="btn" onClick={hit}>Hit</button> <button className="btn" onClick={stand}>Stand</button></div>}
    </div>
  );
}

function Dice({current, onResult}){
  const [bet, setBet] = useState(50000);
  const [target, setTarget] = useState(50);
  const play = ()=>{
    if(!current) return alert('Выберите аккаунт');
    if(current.balance < bet) return alert('Недостаточно средств');
    const roll = Math.random()*100;
    const win = roll < target ? Math.round(bet * (98/target)) : 0;
    const delta = win - bet;
    onResult(delta, 'Dice: roll ' + roll.toFixed(2) + ', ставка ' + bet + ', выигрыш ' + win);
  };
  return (
    <div>
      <div style={{fontWeight:700}}>Dice</div>
      <div style={{marginTop:8}}><input className="input" type="number" value={bet} onChange={e=>setBet(Number(e.target.value))} /> <input className="input" type="number" value={target} onChange={e=>setTarget(Number(e.target.value))} style={{width:80}}/> <button className="btn" onClick={play}>Бросить</button></div>
    </div>
  );
}

function PromoBox({onRedeem, list}){
  const [code, setCode] = useState('');
  return (
    <div>
      <div style={{display:'flex', gap:8}}><input className='input' placeholder='Введите промокод' value={code} onChange={e=>setCode(e.target.value)} /> <button className='btn' onClick={()=>onRedeem(code)}>Активировать</button></div>
      <div style={{marginTop:8}}><strong>Примеры промокодов (не все):</strong> {list.slice(0,6).map(p=>p.code).join(', ')}</div>
    </div>
  );
}

function AccountPanel({users, current, onCreate, onSwitch, onUpdate}){
  const [name, setName] = useState('');
  return (
    <div>
      <div style={{display:'flex', gap:8, alignItems:'center'}}>
        <input className='input' placeholder='Ник' value={name} onChange={e=>setName(e.target.value)} />
        <button className='btn' onClick={()=>{ if(!name.trim()) return onCreate(); onCreate(name.trim()); setName(''); }}>Создать</button>
      </div>
      <div style={{marginTop:8}}>
        <select className='input' value={current?.id||''} onChange={e=>onSwitch(e.target.value)} style={{width:'100%'}}>
          {users.map(u=> <option key={u.id} value={u.id}>{u.name} — {u.balance.toLocaleString('ru-RU')} ₽</option>)}
        </select>
      </div>
      <div style={{marginTop:8}}>
        <button className='btn' onClick={()=>{ if(!current) return alert('Нет текущего'); const amount = prompt('Введите сумму для выдачи (+ для добавления, - для списания)'); if(!amount) return; onUpdate(current.id, { balance: current.balance + Number(amount) }); }}>Выдать/списать</button>
      </div>
    </div>
  );
}
