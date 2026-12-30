"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls } from "@react-three/drei";
import { Chess, Square } from "chess.js";
import { supabase } from "@/lib/supabase";

type Piece = {square:Square; type:string; color:"w"|"b"};
type Room = {id:string; code:string; white_id:string; black_id:string|null; fen:string; moves:string[]; status:string; updated_at:string};
const letters="abcdefgh";
function makeCode(){return Math.random().toString(36).slice(2,8).toUpperCase()}
function Piece3D({piece,selected,onClick}:{piece:Piece;selected:boolean;onClick:()=>void}){
 const white=piece.color==="w";
 const height=piece.type==="k"?1.25:piece.type==="q"?1.12:piece.type==="r" ? 0.88 : piece.type==="b" ? 0.98 : piece.type==="n" ? 0.92 : 0.72;
 return <group position={[letters.indexOf(piece.square[0])-3.5,.08,Number(piece.square[1])-4.5]} onClick={e=>{e.stopPropagation();onClick()}}>
  <mesh position={[0,.025,0]}><cylinderGeometry args={[.34,.38,.07,32]}/><meshStandardMaterial color={selected?"#e8bd54":white?"#e7e2d7":"#202632"} metalness={.55} roughness={.3}/></mesh>
  <mesh position={[0,height*.35,0]}><cylinderGeometry args={[.22,.29,height*.65,32]}/><meshStandardMaterial color={white?"#f5f0e5":"#293242"} metalness={.45} roughness={.24}/></mesh>
  <mesh position={[0,height*.75,0]}><sphereGeometry args={[piece.type==="p"?.19:.25,24,16]}/><meshStandardMaterial color={white?"#fff9ed":"#111827"} metalness={.55} roughness={.2}/></mesh>
  {piece.type!=="p"&&<mesh position={[0,height*.98,0]}><torusGeometry args={[.17,.045,8,24]}/><meshStandardMaterial color={white?"#b7a47c":"#8b9bb4"} metalness={.8}/></mesh>}
 </group>
}
function Board({fen,selected,onSquare}:{fen:string;selected:Square|null;onSquare:(s:Square)=>void}){
 const game=useMemo(()=>new Chess(fen),[fen]);
 const pieces=game.board().flatMap((row,r)=>row.flatMap((p,c)=>p?[{square:(letters[c]+(8-r)) as Square,type:p.type,color:p.color}]:[]));
 return <Canvas camera={{position:[6,8,8],fov:38}} shadows>
  <color attach="background" args={["#101722"]}/><ambientLight intensity={1.2}/><directionalLight position={[4,8,3]} intensity={2.4} castShadow/>
  <group>
   {Array.from({length:64},(_,i)=>{const c=i%8,r=Math.floor(i/8),sq=(letters[c]+(8-r)) as Square,light=(r+c)%2===0;return <mesh key={sq} position={[c-3.5,0,3.5-r]} receiveShadow onClick={()=>onSquare(sq)}><boxGeometry args={[.98,.18,.98]}/><meshStandardMaterial color={selected===sq?"#d9a441":light?"#d9c6a1":"#536477"} roughness={.62}/></mesh>})}
   {pieces.map(p=><Piece3D key={p.square} piece={p} selected={selected===p.square} onClick={()=>onSquare(p.square)}/>)}
  </group><Environment preset="city"/><OrbitControls enablePan={false} minDistance={7} maxDistance={15} maxPolarAngle={Math.PI/2.15}/>
 </Canvas>
}
export default function ChessRoom(){
 const [room,setRoom]=useState<Room|null>(null),[game,setGame]=useState(()=>new Chess()),[name,setName]=useState("Player"),[code,setCode]=useState(""),[playerId,setPlayerId]=useState(""),[selected,setSelected]=useState<Square|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState("Create a room or join with a code."),[history,setHistory]=useState<string[]>([]);
 const role=room?(room.white_id===playerId?"White":room.black_id===playerId?"Black":"Spectator"):"";
 const turn=game.turn()==="w"?"White":"Black";
 useEffect(()=>{if(!supabase)return;supabase.auth.signInAnonymously().then(({data,error})=>{if(error)setMessage("Supabase Auth setup required: enable Anonymous sign-ins.");else if(data.user)setPlayerId(data.user.id)});},[]);
 const syncRoom=useCallback((r:Room)=>{setRoom(r);const g=new Chess(r.fen);setGame(g);setHistory(r.moves||[]);setSelected(null)},[]);
 const createRoom=async()=>{if(!supabase||!playerId){setMessage("Add Supabase environment variables and enable Anonymous sign-ins.");return}setBusy(true);const c=makeCode(),g=new Chess();const {data,error}=await supabase.from("chess_rooms").insert({code:c,white_id:playerId,fen:g.fen(),moves:[],status:"waiting"}).select().single();setBusy(false);if(error){setMessage(error.message);return}syncRoom(data as Room);setCode(c);setMessage("Room created. Share the code with your friend.")};
 const joinRoom=async()=>{if(!supabase||!playerId)return;setBusy(true);const {data,error}=await supabase.rpc("join_chess_room",{room_code:code.trim().toUpperCase()});setBusy(false);if(error||!data){setMessage(error?.message||"Room unavailable or already full.");return}syncRoom(data as Room);setMessage("Joined the room. White moves first.")};
 useEffect(()=>{if(!supabase||!room)return;const ch=supabase.channel("chess-room-"+room.id).on("postgres_changes",{event:"UPDATE",schema:"public",table:"chess_rooms",filter:"id=eq."+room.id},payload=>syncRoom(payload.new as Room)).subscribe();return()=>{supabase?.removeChannel(ch)}},[room?.id,syncRoom]);
 const move=async(from:Square,to:Square)=>{if(!room||!supabase||role==="Spectator"||busy)return;if((role==="White"&&game.turn()!=="w")||(role==="Black"&&game.turn()!=="b")){setMessage("Wait for your turn.");return}const next=new Chess(game.fen());try{next.move({from,to,promotion:"q"})}catch{setSelected(to);return}setBusy(true);const san=[...history,next.history().at(-1)!];const {data,error}=await supabase.from("chess_rooms").update({fen:next.fen(),moves:san,status:next.isGameOver()?"finished":"playing"}).eq("id",room.id).select().single();setBusy(false);if(error){setMessage("Move was not saved: "+error.message);return}syncRoom(data as Room)};
 const onSquare=(s:Square)=>{if(!selected){const p=game.get(s);if(p&&((role==="White"&&p.color==="w")||(role==="Black"&&p.color==="b"))){setSelected(s);return}}else{void move(selected,s);setSelected(null)}};
 const reset=async()=>{if(!room||!supabase||role!=="White")return;const g=new Chess();const {data,error}=await supabase.from("chess_rooms").update({fen:g.fen(),moves:[],status:"playing"}).eq("id",room.id).select().single();if(error)setMessage(error.message);else syncRoom(data as Room)};
 return <main className="shell"><header><div className="brand"><span className="brandIcon">♞</span><div><b>KNIGHTFALL</b><small>3D CHESS ARENA</small></div></div><span className="online"><i/> ONLINE TABLES</span></header>
 <section className="hero"><div><p className="eyebrow">YOUR NEXT MOVE STARTS HERE</p><h1>Think deeper.<br/><em>Play together.</em></h1><p className="sub">A cinematic 3D chess room for you and your friends.</p></div><div className="roomControls"><label>PLAYER NAME</label><input value={name} onChange={e=>setName(e.target.value)} maxLength={20}/><button disabled={busy} onClick={createRoom}>＋ Create private room</button><div className="join"><input placeholder="ROOM CODE" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} maxLength={6}/><button className="secondary" disabled={busy||code.length<4} onClick={joinRoom}>Join</button></div></div></section>
 <section className="gameLayout"><div className="boardWrap"><div className="boardTop"><div><small>TABLE</small><b>{room?`#${room.code}`:"PRACTICE TABLE"}</b></div><span className="turnPill">{room?role+" · ":""}{turn} TO MOVE</span></div><div className="canvas"><Board fen={game.fen()} selected={selected} onSquare={onSquare}/></div><div className="boardBottom"><span>♔ WHITE</span><span>♚ BLACK</span></div></div>
 <aside className="side"><div className="panel"><p className="eyebrow">MATCH STATUS</p><h2>{game.isCheckmate()?"Checkmate":game.isDraw()?"Draw":room?room.status==="waiting"?"Waiting for friend":"In progress":"Ready to play"}</h2><p className="muted">{message}</p>{room&&<><div className="codeBox"><small>SHARE THIS ROOM CODE</small><strong>{room.code}</strong><button onClick={()=>navigator.clipboard.writeText(room.code)}>Copy code</button></div><div className="players"><span>♔ White <b>{room.white_id===playerId?name:"Host"}</b></span><span>♚ Black <b>{room.black_id?"Guest":"Waiting…"}</b></span></div></>}<button className="secondary full" onClick={reset} disabled={!room||role!=="White"}>↻ Restart match</button></div>
 <div className="panel moves"><p className="eyebrow">MOVE HISTORY</p>{history.length?history.map((m,i)=><div className="move" key={i}><span>{Math.floor(i/2)+1}{i%2?".":"…"}</span>{m}</div>):<p className="muted">Moves will appear here.</p>}</div><p className="footnote">Select a piece, then select its destination. Drag-to-move and promotion choice are coming next.</p></aside></section>
 <footer>KNIGHTFALL 3D · BUILT FOR FRIENDLY RIVALRIES</footer></main>
}