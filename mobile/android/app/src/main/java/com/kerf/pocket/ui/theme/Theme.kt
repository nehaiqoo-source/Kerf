package com.kerf.pocket.ui.theme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
@Composable
fun WebShellTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = darkColorScheme(primary=Color(0xFFFFAC91), background=Color(0xFF241C36), surface=Color(0xFF30233F), onPrimary=Color(0xFF35223D), onBackground=Color(0xFFF4EDF9)), typography=Typography, content=content)
}
