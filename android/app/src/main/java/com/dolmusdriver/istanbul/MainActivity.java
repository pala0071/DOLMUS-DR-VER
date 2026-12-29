package com.dolmusdriver.istanbul;
import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebSettings;
import android.webkit.WebChromeClient;
public class MainActivity extends Activity {
 private WebView view;
 @Override public void onCreate(Bundle b){
 super.onCreate(b);getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN,WindowManager.LayoutParams.FLAG_FULLSCREEN);
 getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
 view=new WebView(this);view.setBackgroundColor(0xff111b22);
 WebSettings s=view.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setDatabaseEnabled(true);s.setAllowFileAccess(true);s.setUseWideViewPort(true);s.setLoadWithOverviewMode(true);s.setUserAgentString(s.getUserAgentString()+" DolmusDriverAndroid");s.setSupportZoom(false);
 view.setWebViewClient(new WebViewClient());view.setWebChromeClient(new WebChromeClient());setContentView(view);immersive();view.loadUrl("file:///android_asset/index.html");
 }
 private void immersive(){getWindow().getDecorView().setSystemUiVisibility(5894);}
 @Override public void onWindowFocusChanged(boolean f){super.onWindowFocusChanged(f);if(f)immersive();}
 @Override public void onBackPressed(){if(view!=null)view.loadUrl("javascript:if(typeof openPanel==='function'){paused?closePanel():openPanel('menu')}");}
 @Override protected void onPause(){super.onPause();if(view!=null){view.loadUrl("javascript:if(typeof openPanel==='function'&&!paused)openPanel('menu')");view.onPause();}}
 @Override protected void onResume(){super.onResume();if(view!=null)view.onResume();immersive();}
}
