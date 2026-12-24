using System.ComponentModel.DataAnnotations;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using FixMyArea.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.FileProviders;

namespace FixMyArea.Tests;

public sealed class UploadTests : IDisposable
{
    private sealed class TestEnvironment : IWebHostEnvironment
    {
        public string ContentRootPath { get; set; } = Path.Combine(AppContext.BaseDirectory, Guid.NewGuid().ToString("N"));
        public string WebRootPath { get; set; } = "";
        public string EnvironmentName { get; set; } = "Test";
        public string ApplicationName { get; set; } = "FixMyArea.Tests";
        public IFileProvider ContentRootFileProvider { get; set; } = new NullFileProvider();
        public IFileProvider WebRootFileProvider { get; set; } = new NullFileProvider();
    }

    private readonly TestEnvironment env = new();
    private CivicService Service => new(null!, null!, null!, null!, env);
    public void Dispose()
    {
        if (Directory.Exists(env.ContentRootPath)) Directory.Delete(env.ContentRootPath, true);
    }

    [Theory]
    [InlineData(0, 0, 0)]
    [InlineData(8388609, 255, 216)]
    [InlineData(50, 71, 73)]
    [InlineData(50, 137, 80)]
    [InlineData(50, 255, 216)]
    public async Task InvalidOrSpoofedPhotoLeavesNoFile(int length, byte first, byte second)
    {
        using var stream = new MemoryStream([first, second, .. new byte[48]]);
        var file = new FormFile(stream, 0, length, "Photo", "photo.jpg");
        await Assert.ThrowsAsync<ValidationException>(() => Service.Upload(file));
        Assert.False(Directory.Exists(Service.Storage));
    }

    [Theory]
    [InlineData(true, 3200, 100, 1600, 50)]
    [InlineData(false, 40, 80, 40, 80)]
    public async Task RealPhotoGetsSafeKeyAndBoundedJpeg(bool png, int w, int h, int expectedW, int expectedH)
    {
        using var stream = new MemoryStream();
        var bitmap = BitmapSource.Create(w, h, 96, 96, PixelFormats.Bgr24, null, new byte[w*h*3], w*3);
        BitmapEncoder encoder = png ? new PngBitmapEncoder() : new JpegBitmapEncoder();
        encoder.Frames.Add(BitmapFrame.Create(bitmap));
        encoder.Save(stream);
        stream.Position = 0;
        var key = await Service.Upload(new FormFile(stream, 0, stream.Length, "Photo", "../source.png"));
        Assert.Matches("^[0-9a-f]{32}\\.jpg$", key);
        using var saved = File.OpenRead(Path.Combine(Service.Storage, key));
        var frame = new JpegBitmapDecoder(saved, BitmapCreateOptions.None, BitmapCacheOption.OnLoad).Frames.Single();
        Assert.Equal(expectedW, frame.PixelWidth);
        Assert.Equal(expectedH, frame.PixelHeight);
    }
}
