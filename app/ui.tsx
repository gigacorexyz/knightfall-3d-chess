"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, OrbitControls } from "@react-three/drei";
import { Chess, Square } from "chess.js";
import { Vector2 } from "three";
import { supabase } from "@/lib/supabase";

type Piece = {square:Square; type:string; color:"w"|"b"};
type Room = {id:string; code:string; white_id:string; black_id:string|null; fen:string; moves:string[]; status:string; updated_at:string};
const letters="abcdefgh";
function makeCode(){return Math.random().toString(36).slice(2,8).toUpperCase()}
function Piece3D({piece,selected,onClick}:{piece:Piece;selected:boolean;onClick:()=>void}){
 const white=piece.color==="w";
 const material=white?"#eee8dc":"#263142";
 const trim=white?"#b49a70":"#8795a8";
 const profile=useMemo(()=>{
  const p=(items:number[][])=>items.map(([x,y])=>new Vector2(x,y));
  const base=p([[0,0],[.22,0],[.3,.035],[.34,.09],[.32,.14],[.25,.18],[.23,.22],[.2,.26]]);
  const stems:Record<string,number[][]>={
   p:[[.19,.22],[.17,.27],[.12,.34],[.105,.48],[.13,.58],[.19,.64]],
   r:[[.2,.22],[.18,.28],[.14,.36],[.14,.59],[.18,.64],[.2,.68]],
   b:[[.2,.22],[.16,.29],[.12,.4],[.11,.58],[.16,.68],[.2,.73]],
   q:[[.2,.22],[.16,.3],[.12,.42],[.12,.62],[.18,.7],[.21,.76]],
   k:[[.2,.22],[.16,.31],[.13,.46],[.12,.68],[.17,.76],[.22,.8]],
   n:[[.2,.22],[.16,.3],[.13,.43],[.14,.59],[.19,.66],[.2,.7]]
  };
  const top:Record<string,number[][]>={
   p:[[.19,.64],[.18,.68],[.16,.72],[.12,.75],[.1,.8],[.12,.86],[.17,.89],[.2,.86],[.21,.81]],
   r:[[.2,.68],[.22,.72],[.23,.78],[.23,.84],[.2,.88],[.18,.9]],
   b:[[.2,.73],[.16,.78],[.13,.84],[.12,.9],[.16,.95],[.2,.98]],
   q:[[.21,.76],[.23,.81],[.25,.86],[.24,.91],[.2,.95],[.17,.92]],
   k:[[.22,.8],[.23,.85],[.27,.9],[.28,.95],[.24,.99],[.2,1.02]],
   n:[[.2,.7],[.24,.75],[.27,.8],[.26,.84],[.22,.87]]
  };
  return [...base,...stems[piece.type],...top[piece.type],[0,top[piece.type].at(-1)![1]]].map(([x,y])=>new Vector2(x,y));
 },[piece.type]);
 const gold=useMemo(()=>new Vector2(.255,.19),[]);
 return <group position={[letters.indexOf(piece.square[0])-3.5,.1,Number(piece.square[1])-4.5]} onClick={e=>{e.stopPropagation();onClick()}}>
  <mesh castShadow receiveShadow><latheGeometry args={[profile,48]}/><meshPhysicalMaterial color={material} metalness={white?.34:.62} roughness={white?.2:.24} clearcoat={.85} clearcoatRoughness={.14}/></mesh>
  <mesh position={[0,.2,0]}><torusGeometry args={[.255,.025,10,48]}/><meshStandardMaterial color={trim} metalness={.85} roughness={.2}/></mesh>
  <mesh position={[0,.27,0]}><torusGeometry args={[.205,.018,10,48]}/><meshStandardMaterial color={trim} metalness={.8}/></mesh>
  {piece.type==="p"&&<mesh position={[0,.91,0]}><sphereGeometry args={[.105,32,24]}/><meshPhysicalMaterial color={material} metalness={.35} roughness={.18} clearcoat={1}/></mesh>}
  {piece.type==="r"&&<group position={[0,.91,0]}>{Array.from({length:8},(_,i)=><mesh key={i} position={[Math.sin(i*Math.PI/4)*.16,.04,Math.cos(i*Math.PI/4)*.16]}><boxGeometry args={[.105,.13,.105]}/><meshPhysicalMaterial color={material} metalness={.4} roughness={.22}/></mesh>)}</group>}
  {piece.type==="b"&&<><mesh position={[0,.91,0]}><sphereGeometry args={[.14,32,24]}/><meshPhysicalMaterial color={material} metalness={.4} roughness={.18}/></mesh><mesh position={[0,1.02,0]} rotation={[0,0,.38]}><boxGeometry args={[.035,.2,.045]}/><meshStandardMaterial color={trim}/></mesh></>}
  {piece.type==="q"&&<group position={[0,.94,0]}><mesh><torusGeometry args={[.17,.035,12,40]}/><meshStandardMaterial color={trim} metalness={.85}/></mesh>{Array.from({length:6},(_,i)=><mesh key={i} position={[Math.sin(i*Math.PI/3)*.16,.08,Math.cos(i*Math.PI/3)*.16]}><sphereGeometry args={[.055,20,16]}/><meshPhysicalMaterial color={material} metalness={.4} roughness={.17}/></mesh>)}<mesh position={[0,.17,0]}><sphereGeometry args={[.055,20,16]}/><meshPhysicalMaterial color={trim} metalness={.8}/></mesh></group>}
  {piece.type==="k"&&<group position={[0,1.02,0]}><mesh><sphereGeometry args={[.075,24,16]}/><meshPhysicalMaterial color={trim} metalness={.8}/></mesh><mesh position={[0,.12,0]}><boxGeometry args={[.045,.2,.045]}/><meshStandardMaterial color={trim} metalness={.85}/></mesh><mesh position={[0,.14,0]}><boxGeometry args={[.17,.045,.045]}/><meshStandardMaterial color={trim} metalness={.85}/></mesh></group>}
  {piece.type==="n"&&<group position={[0,.83,0]} rotation={[0,-.18,0]}><mesh position={[0,.18,.015]} rotation={[.08,0,-.18]} scale={[.2,.29,.15]}><sphereGeometry args={[1,32,24]}/><meshPhysicalMaterial color={material} metalness={.35} roughness={.2} clearcoat={.8}/></mesh><mesh position={[0,.4,.02]} rotation={[0,0,-.2]}><coneGeometry args={[.085,.22,4]}/><meshPhysicalMaterial color={material} metalness={.35} roughness={.2}/></mesh><mesh position={[.1,.25,.13]}><sphereGeometry args={[.025,16,12]}/><meshStandardMaterial color={trim}/></mesh><mesh position={[-.1,.25,.13]}><sphereGeometry args={[.025,16,12]}/><meshStandardMaterial color={trim}/></mesh><mesh position={[0,.08,.16]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.065,.012,8,24]}/><meshStandardMaterial color={trim}/></mesh></group>}
  {selected&&<mesh position={[0,.015,0]} rotation={[-Math.PI/2,0,0]}><ringGeometry args={[.37,.41,48]}/><meshBasicMaterial color="#f0c66f"/></mesh>}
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
 const createRoom=async()=>{if(!supabase){setMessage("Supabase connection is missing. Check the Vercel environment variables.");return}setBusy(true);try{let uid=playerId;const {data:sessionData}=await supabase.auth.getSession();if(sessionData.session?.user)uid=sessionData.session.user.id;if(!uid){const {data:authData,error:authError}=await supabase.auth.signInAnonymously();if(authError)throw authError;uid=authData.user?.id||""}if(!uid)throw new Error("Could not create an anonymous player session.");setPlayerId(uid);const g=new Chess();let created:Room|null=null;let lastError:Error|null=null;for(let i=0;i<3&&!created;i++){const c=makeCode();const {data,error}=await supabase.from("chess_rooms").insert({code:c,white_id:uid,fen:g.fen(),moves:[],status:"waiting"}).select().single();if(!error&&data){created=data as Room;setCode(c);break}lastError=error}if(!created)throw lastError||new Error("Room creation failed. Please try again.");syncRoom(created);setMessage("Room created successfully. Share the code with your friend.")}catch(err){setMessage(err instanceof Error?err.message:"Room creation failed. Please try again.")}finally{setBusy(false)}};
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