import {useState,useEffect} from 'react'
import {useNavigate} from 'react-router'
import {ArrowRight, CircleHelp, Eye, EyeOff, Lock, User, Building2, Loader2, ShieldCheck, Check} from 'lucide-react'
import {Modal,useTheme} from '@figma/astraui'
import {Assembly, Brand} from './Identity'
import './login.css'

const sampleUser='wanggong'
const samplePass='12345678'
function savedUser(){
  try{return localStorage.getItem('hs-user')??sampleUser}catch{return sampleUser}
}
export default function Login(){
 const navigate=useNavigate()
 const {setTheme}=useTheme()
 useEffect(()=>{setTheme('light')},[setTheme])
 const [name,writeName]=useState(savedUser)
 const [pass,writePass]=useState(()=>savedUser()?samplePass:'')
 const [show,showPass]=useState(false)
 const [remember,save]=useState(()=>!!savedUser())
 const [error,setError]=useState('')
 const [wait,setWait]=useState(false)
 const [panel,open]=useState<'忘记密码'|'登录帮助'|'企业单点登录'|''>('')
 const submit=(sso=false)=>{
    if(wait)return
    if(!sso){
      if(!/^[a-zA-Z]+$/.test(name.trim()))return setError('请输入由英文字母组成的企业账号')
      if(pass!==samplePass)return setError('密码有误，可通过“忘记密码”恢复演示账号')
    }
    try{localStorage.setItem('hs-user',remember?(sso?sampleUser:name.trim()):'')}catch{}
    setError('')
    open('')
    setWait(true)
    setTimeout(()=>navigate('/dashboard'),420)
 }
 return <div className="access">
  <section className="blueprint">
    <Brand/>
    <div className="product">
      <h1>企业 <em>AI</em> 智能化平台</h1>
      <p>连接研发、生产与经营，让 AI 融入每一道工序</p>
    </div>
    <Assembly full/>
    <div className="specs">
      {[['6','接入业务系统'],['8','在线智能体'],['1,284','今日 AI 任务']].map(([num,label])=><div key={label}><b>{num}</b><span>{label}</span></div>)}
    </div>
    <div className="system"><i/>系统运行正常<span/>数据实时同步</div>
  </section>
  <main className="login-stage">
   <button className="access-help" onClick={()=>open('登录帮助')}><CircleHelp size={17}/>登录帮助</button>
   <form className="entry" onSubmit={e=>{e.preventDefault();submit()}} onChange={()=>setError('')}>
    <h2>欢迎回来</h2>
    <p>请使用企业账号登录平台</p>
    <label htmlFor="username">企业账号</label>
    <div className="box"><User/><input id="username" autoComplete="username" placeholder="请输入企业账号" autoCapitalize="none" spellCheck={false} value={name} onChange={e=>writeName(e.target.value)}/></div>
    <label htmlFor="password">登录密码</label>
    <div className="box"><Lock/><input id="password" type={show?'text':'password'} autoComplete="current-password" placeholder="请输入登录密码" value={pass} onChange={e=>writePass(e.target.value)}/><button aria-label={show?'隐藏密码':'显示密码'} type="button" onClick={()=>showPass(!show)}>{show?<EyeOff/>:<Eye/>}</button></div>
    <div className="extras">
      <label><input type="checkbox" checked={remember} onChange={e=>save(e.target.checked)}/><span>{remember&&<Check size={12} strokeWidth={3.5}/>}</span>记住账号</label>
      <button type="button" onClick={()=>open('忘记密码')}>忘记密码？</button>
    </div>
    {error&&<div className="wrong" role="alert">{error}</div>}
    <button disabled={wait} className="submit" type="submit">{wait?<><Loader2 className="animate-spin" size={18}/>正在登录</>:<>登录平台<ArrowRight size={19}/></>}</button>
    <div className="either">其他登录方式</div>
    <button className="sso" type="button" onClick={()=>open('企业单点登录')}><Building2 size={18}/>企业单点登录 (SSO)</button>
   </form>
   <footer>© 2026 华盛装备制造集团</footer>
  </main>
  <Modal isOpen={!!panel} onClose={()=>open('')} title={panel} size="small">
    <div className="login-help-body">
      {panel==='企业单点登录'?<>
        <p><ShieldCheck size={18}/> 华盛装备制造集团 · 统一身份认证</p>
        <b>王工　/　研发中心 · 研发工程师</b>
        <div>使用此演示身份进入工作台，体验研发设计、企业问数与质量追溯等业务流程。</div>
        <button className="submit" onClick={()=>submit(true)}>确认登录 <ArrowRight size={18}/></button>
      </>:<>
        <div>这是本地交互演示。使用下方账号即可体验全部功能，无需输入真实账号或密码。</div>
        <b>企业账号　{sampleUser}<br/>登录密码　{samplePass}</b>
        {panel==='登录帮助'&&<div>登录后可在工作台选择“演示指南”，按步骤体验研发设计或客户经营流程。</div>}
        <button className="submit" onClick={()=>{writeName(sampleUser);writePass(samplePass);open('');setError('');showPass(false)}}>填入演示账号</button>
      </>}
    </div>
  </Modal>
 </div>
}
