using System;
using System.IO;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Drawing;
using System.Windows.Forms;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Terra Imperium")]
[assembly: AssemblyDescription("Echtzeit-Weltstrategie")]
[assembly: AssemblyProduct("Terra Imperium")]
[assembly: AssemblyVersion("3.1.0.0")]

namespace TerraImperium {
 class GameWindow : Form {
  const string Origin = "https://terra.invalid/";
  readonly WebView2 view = new WebView2();
  readonly System.Windows.Forms.Timer clock = new System.Windows.Forms.Timer { Interval=80 };
  readonly Stopwatch elapsed = new Stopwatch();
  readonly string data;
  readonly bool test;
  bool closing, ready, exit, fullscreen;
  FormWindowState previous;
  CoreWebView2CreationProperties properties;
  public GameWindow(bool verify) {
   test=verify;
   data=test ? Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Testprofil") :
     Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"TerraImperium");
   Directory.CreateDirectory(data);
   Text="Terra Imperium  ·  Strategiezentrale 3.1";
   Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
   BackColor=Color.FromArgb(6,15,28);
   StartPosition=FormStartPosition.CenterScreen;
   ClientSize=new Size(1440,900);
   MinimumSize=new Size(900,600);
   if(test){ShowInTaskbar=false;Opacity=0;}else WindowState=FormWindowState.Maximized;
   view.Dock=DockStyle.Fill;
   view.DefaultBackgroundColor=BackColor;
   properties=new CoreWebView2CreationProperties { UserDataFolder=Path.Combine(data,"Profil") };
   view.CreationProperties=properties;
   Controls.Add(view);
   Shown+=Initialize;
   Resize+=delegate {
    if(!ready||closing)return;
    elapsed.Restart();
    view.CoreWebView2.PostWebMessageAsString(WindowState==FormWindowState.Minimized?"hide":"show");
   };
   clock.Tick+=delegate {
    if(!ready||closing||WindowState==FormWindowState.Minimized)return;
    long ms=elapsed.ElapsedMilliseconds;elapsed.Restart();
    view.CoreWebView2.PostWebMessageAsJson(Math.Min(ms,500).ToString());
   };
   FormClosing+=ClosingGame;
  }
  async void Initialize(object sender,EventArgs args){
   try {
    await view.EnsureCoreWebView2Async();
    var core=view.CoreWebView2;
    core.Settings.AreDefaultContextMenusEnabled=false;
    core.Settings.AreDevToolsEnabled=false;
    core.Settings.IsZoomControlEnabled=false;
    core.Settings.AreBrowserAcceleratorKeysEnabled=false;
    core.Settings.IsStatusBarEnabled=false;
    core.Settings.IsSwipeNavigationEnabled=false;
    core.NewWindowRequested+=(a,b)=>{b.Handled=true;};
    core.NavigationStarting+=(a,b)=>{ if(b.Uri!=Origin)b.Cancel=true; };
    core.AddWebResourceRequestedFilter("*",CoreWebView2WebResourceContext.All);
    core.WebResourceRequested+=(a,b)=>{
     if(b.Request.Uri==Origin){
      var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("Terra.Game");
      b.Response=core.Environment.CreateWebResourceResponse(stream,200,"OK",
       "Content-Type: text/html; charset=utf-8\r\nCache-Control: no-store\r\nContent-Security-Policy: default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:");
     } else b.Response=core.Environment.CreateWebResourceResponse(null,404,"Offline","");
    };
    core.WebMessageReceived+=Message;
    core.NavigationCompleted+=(a,b)=>{if(!b.IsSuccess)Fail("Ladefehler "+b.WebErrorStatus);};
    core.ProcessFailed+=(a,b)=>{if(!closing)Fail("Anzeige unterbrochen: "+b.ProcessFailedKind);};
    // Restore only the four saves written by this game. Never run file contents as code.
    var script=new StringBuilder();
    for(int slot=0;slot<=3;slot++){
     string file=SavePath(slot);
     if(!test && File.Exists(file)){
      string raw=Convert.ToBase64String(File.ReadAllBytes(file));
      script.Append("localStorage.setItem('TerraImperium:1:"+slot+"',new TextDecoder().decode(Uint8Array.from(atob('"+raw+"'),c=>c.charCodeAt(0))));\n");
     }
    }
    if(test)script.Append("localStorage.clear();");
    if(script.Length>0)await core.AddScriptToExecuteOnDocumentCreatedAsync(script.ToString());
    core.Navigate(Origin);
    await Task.Delay(15000);
    if(!ready&&!closing&&!IsDisposed)Fail("Die Spieloberfläche wurde nicht geladen.");
   }catch(Exception e){Fail(e.ToString());}
  }
  string SavePath(int n){return Path.Combine(data,n==0?"Automatisch.json":"Spielstand-"+n+".json");}
  void Message(object sender,CoreWebView2WebMessageReceivedEventArgs a){
   if(a.Source!=Origin)return;
   string msg=a.TryGetWebMessageAsString();
   if(msg=="ready"){
    ready=true;elapsed.Restart();clock.Start();view.Focus();
    if(test)Verify();
   }else if(msg=="closed"&&closing){exit=true;Close();}
   else if(msg=="fullscreen"){
    if(!fullscreen){
     previous=WindowState;WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;WindowState=FormWindowState.Maximized;
    }else{
     WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.Sizable;WindowState=previous;
    }
    fullscreen=!fullscreen;
   }else if(msg.StartsWith("save",StringComparison.Ordinal)&&msg.Length>6&&msg[4]>='0'&&msg[4]<='3'&&msg[5]=='{'){
    try{
     string file=SavePath(msg[4]-'0');
     string temp=file+".tmp";
     File.WriteAllText(temp,msg.Substring(5),new UTF8Encoding(false));
     if(File.Exists(file))File.Replace(temp,file,file+".bak");else File.Move(temp,file);
    }catch(Exception e){if(test)Fail(e.ToString());else view.CoreWebView2.PostWebMessageAsString("saveError");}
   }
  }
  async void ClosingGame(object sender,FormClosingEventArgs e){
   if(exit||!ready||e.CloseReason==CloseReason.WindowsShutDown)return;
   e.Cancel=true;if(closing)return;
   closing=true;clock.Stop();view.CoreWebView2.PostWebMessageAsString("close");
   await Task.Delay(1400);
   if(!IsDisposed){exit=true;Close();}
  }
  void Fail(string message){
   if(exit)return;
   exit=true;clock.Stop();Environment.ExitCode=1;
   if(test)File.WriteAllText(Path.Combine(data,"Result.txt"),message);
   else MessageBox.Show(message,"Terra Imperium",MessageBoxButtons.OK,MessageBoxIcon.Error);
   Close();
  }
  async void Verify(){
   try{
    var core=view.CoreWebView2;
    await Task.Delay(2600);
    string result=await core.ExecuteScriptAsync("JSON.stringify([ready,s.day,document.querySelector('#round').innerText])");
    if(await core.ExecuteScriptAsync("ready && s.day>1")!="true")throw new Exception("Timer: "+result);
    await core.ExecuteScriptAsync("toggleTime();storeGame(1);show('arsenal');changeTab(1);");
    await Task.Delay(700);
    using(var file=File.Create(Path.Combine(data,"App.png")))await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
    if(!File.Exists(SavePath(1)))throw new Exception("Kein Spielstand");
    await core.ExecuteScriptAsync("show('');toggleTime(8);");
    await Task.Delay(1800);
    if(await core.ExecuteScriptAsync("s.days>=10 && relations().length>0")!="true")throw new Exception("Zeit oder Diplomatie");
    File.WriteAllText(Path.Combine(data,"Result.txt"),"OK "+result+" "+await core.ExecuteScriptAsync("[s.days,relations().length]"));
    Close();
   }catch(Exception e){Fail(e.ToString());}
  }
  [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
  [STAThread] static void Main(string[] args){
   bool test=args.Length==1&&args[0]=="--selftest",first;
   using(var guard=new Mutex(true,test?"Local\\TerraImperium.Test":"Local\\TerraImperium.Game",out first)){
    if(!first)return;
    SetProcessDPIAware();Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
    Application.Run(new GameWindow(test));
   }
  }
 }
}
