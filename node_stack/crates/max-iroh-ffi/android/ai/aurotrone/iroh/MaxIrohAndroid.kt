package ai.max.iroh

import android.content.Context

/** Call from Application.onCreate before any endpoint is bound. */
object MaxIrohAndroid {
    init { System.loadLibrary("max_iroh_ffi") }

    fun install(context: Context) = installNative(context.applicationContext)

    @JvmStatic private external fun installNative(application: Context)
}
